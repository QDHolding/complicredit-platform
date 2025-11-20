import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { documentRouter } from "./documentRouter";
import { creditRouter } from "./creditRouter";
import { recommendationsRouter } from "./recommendationsRouter";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  business: router({
    create: protectedProcedure
      .input(z.object({
        businessName: z.string().min(1),
        ein: z.string().optional(),
        entityType: z.string().optional(),
        naicsCode: z.string().optional(),
        industry: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        websiteUrl: z.string().optional(),
        phoneNumber: z.string().optional(),
        employeeCount: z.number().optional(),
        annualRevenue: z.number().optional(),
        foundedYear: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.createBusinessProfile({
          userId: ctx.user.id,
          ...input,
        });
        return { success: true };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getBusinessProfilesByUserId(ctx.user.id);
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getBusinessProfileById(input.id);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        businessName: z.string().optional(),
        ein: z.string().optional(),
        entityType: z.string().optional(),
        naicsCode: z.string().optional(),
        industry: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
        zipCode: z.string().optional(),
        websiteUrl: z.string().optional(),
        phoneNumber: z.string().optional(),
        employeeCount: z.number().optional(),
        annualRevenue: z.number().optional(),
        foundedYear: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateBusinessProfile(id, updates);
        return { success: true };
      }),
  }),

  compliance: router({
    scan: protectedProcedure
      .input(z.object({
        businessProfileId: z.number(),
      }))
      .mutation(async ({ input }) => {
        const profile = await db.getBusinessProfileById(input.businessProfileId);
        if (!profile) {
          throw new Error("Business profile not found");
        }

        // Use AI to analyze compliance requirements
        const prompt = `You are a business compliance expert. Analyze the following business and provide a comprehensive compliance assessment.

Business Information:
- Name: ${profile.businessName}
- Entity Type: ${profile.entityType || 'Not specified'}
- Industry: ${profile.industry || 'Not specified'}
- NAICS Code: ${profile.naicsCode || 'Not specified'}
- Location: ${profile.city || ''}, ${profile.state || ''}
- Employee Count: ${profile.employeeCount || 'Not specified'}
- Annual Revenue: ${profile.annualRevenue ? `$${profile.annualRevenue}` : 'Not specified'}

Provide a detailed compliance analysis in JSON format with the following structure:
{
  "overallScore": <number 0-100>,
  "federalScore": <number 0-100>,
  "stateScore": <number 0-100>,
  "localScore": <number 0-100>,
  "summary": "<brief summary of compliance status>",
  "items": [
    {
      "category": "<Federal|State|Local>",
      "requirement": "<requirement name>",
      "status": "<compliant|non_compliant|partial|unknown>",
      "priority": "<critical|high|medium|low>",
      "description": "<detailed description>",
      "actionSteps": "<specific steps to achieve compliance>"
    }
  ],
  "recommendations": "<overall recommendations for improving compliance>"
}

Focus on:
1. Federal requirements (EIN registration, tax compliance, labor laws, industry-specific regulations)
2. State requirements (business registration, state taxes, licenses)
3. Local requirements (business licenses, zoning, permits)
4. Industry-specific compliance needs based on NAICS code`;

        const response = await invokeLLM({
          messages: [
            { role: "system", content: "You are a business compliance expert. Always respond with valid JSON." },
            { role: "user", content: prompt }
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "compliance_analysis",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  overallScore: { type: "number" },
                  federalScore: { type: "number" },
                  stateScore: { type: "number" },
                  localScore: { type: "number" },
                  summary: { type: "string" },
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        category: { type: "string" },
                        requirement: { type: "string" },
                        status: { type: "string" },
                        priority: { type: "string" },
                        description: { type: "string" },
                        actionSteps: { type: "string" }
                      },
                      required: ["category", "requirement", "status", "priority", "description", "actionSteps"],
                      additionalProperties: false
                    }
                  },
                  recommendations: { type: "string" }
                },
                required: ["overallScore", "federalScore", "stateScore", "localScore", "summary", "items", "recommendations"],
                additionalProperties: false
              }
            }
          }
        });

        const content = response.choices[0]?.message.content;
        const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
        const analysis = JSON.parse(contentStr || "{}");

        // Store the scan results
        const scanResult = await db.createComplianceScan({
          businessProfileId: input.businessProfileId,
          overallScore: Math.round(analysis.overallScore),
          federalScore: Math.round(analysis.federalScore),
          stateScore: Math.round(analysis.stateScore),
          localScore: Math.round(analysis.localScore),
          analysisData: JSON.stringify({ summary: analysis.summary }),
          recommendations: analysis.recommendations,
        });

        const scanId = Number(scanResult.insertId);
        
        if (isNaN(scanId) || scanId === 0) {
          throw new Error("Failed to get scan ID from database");
        }

        // Store individual compliance items
        if (analysis.items && analysis.items.length > 0) {
          await db.createComplianceItems(
            analysis.items.map((item: any) => ({
              scanId,
              category: item.category,
              requirement: item.requirement,
              status: item.status as "compliant" | "non_compliant" | "partial" | "unknown",
              priority: item.priority as "critical" | "high" | "medium" | "low",
              description: item.description,
              actionSteps: item.actionSteps,
              dueDate: null,
              completedAt: null,
            }))
          );
        }

        return { success: true, scanId };
      }),

    getLatest: protectedProcedure
      .input(z.object({ businessProfileId: z.number() }))
      .query(async ({ input }) => {
        const scan = await db.getLatestComplianceScan(input.businessProfileId);
        if (!scan) return null;

        const items = await db.getComplianceItemsByScanId(scan.id);
        return { ...scan, items };
      }),

    getHistory: protectedProcedure
      .input(z.object({ businessProfileId: z.number() }))
      .query(async ({ input }) => {
        return db.getComplianceScansByBusinessId(input.businessProfileId);
      }),

    updateItem: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["compliant", "non_compliant", "partial", "unknown"]).optional(),
        completedAt: z.date().nullable().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        await db.updateComplianceItem(id, updates);
        return { success: true };
      }),
  }),

  documents: documentRouter,
  credit: creditRouter,
  recommendations: recommendationsRouter,
});

export type AppRouter = typeof appRouter;
