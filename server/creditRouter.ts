import { protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import { randomBytes } from "crypto";

async function analyzeCreditReport(
  reportData: string,
  businessProfile: any
): Promise<{
  creditScore: number;
  factors: string[];
  recommendations: string[];
}> {
  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content:
          "You are a business credit analysis expert. Analyze credit report data and provide actionable insights.",
      },
      {
        role: "user",
        content: `Analyze this business credit information and provide a detailed assessment:

Business: ${businessProfile.businessName}
Industry: ${businessProfile.industry || "Not specified"}
Entity Type: ${businessProfile.entityType || "Not specified"}
Annual Revenue: ${businessProfile.annualRevenue ? `$${businessProfile.annualRevenue.toLocaleString()}` : "Not specified"}
Employee Count: ${businessProfile.employeeCount || "Not specified"}

Credit Report Data:
${reportData}

Provide your analysis in JSON format with:
{
  "creditScore": <estimated score 0-100>,
  "factors": [<array of key factors affecting the score>],
  "recommendations": [<array of specific actionable recommendations>]
}`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "credit_analysis",
        strict: true,
        schema: {
          type: "object",
          properties: {
            creditScore: {
              type: "integer",
              description: "Estimated credit score from 0-100",
            },
            factors: {
              type: "array",
              items: { type: "string" },
              description: "Key factors affecting the credit score",
            },
            recommendations: {
              type: "array",
              items: { type: "string" },
              description: "Actionable recommendations to improve credit",
            },
          },
          required: ["creditScore", "factors", "recommendations"],
          additionalProperties: false,
        },
      },
    },
  });

  const content =
    typeof response.choices[0]?.message.content === "string"
      ? response.choices[0].message.content
      : JSON.stringify(response.choices[0]?.message.content);

  return JSON.parse(content);
}

async function calculateCreditReadinessScore(
  businessProfile: any,
  complianceScan: any,
  creditReport: any
): Promise<{
  overallScore: number;
  complianceScore: number;
  creditHistoryScore: number;
  businessAgeScore: number;
  revenueScore: number;
  factors: string[];
  recommendations: string[];
  tier: "starter" | "intermediate" | "advanced" | "expert";
}> {
  // Calculate individual scores
  const complianceScore = complianceScan?.overallScore || 0;
  
  const creditHistoryScore = creditReport?.creditScore || 0;
  
  // Business age score (0-100)
  const foundedYear = businessProfile.foundedYear || new Date().getFullYear();
  const businessAge = new Date().getFullYear() - foundedYear;
  const businessAgeScore = Math.min(100, (businessAge / 5) * 100);
  
  // Revenue score (0-100)
  const revenue = businessProfile.annualRevenue || 0;
  const revenueScore = Math.min(100, (revenue / 1000000) * 50);
  
  // Overall score (weighted average)
  const overallScore = Math.round(
    complianceScore * 0.3 +
    creditHistoryScore * 0.4 +
    businessAgeScore * 0.15 +
    revenueScore * 0.15
  );
  
  // Determine tier
  let tier: "starter" | "intermediate" | "advanced" | "expert";
  if (overallScore >= 80) tier = "expert";
  else if (overallScore >= 60) tier = "advanced";
  else if (overallScore >= 40) tier = "intermediate";
  else tier = "starter";
  
  // Generate factors and recommendations
  const factors: string[] = [];
  const recommendations: string[] = [];
  
  if (complianceScore < 70) {
    factors.push("Compliance gaps need attention");
    recommendations.push("Complete all compliance requirements to improve your score");
  }
  
  if (creditHistoryScore < 60) {
    factors.push("Limited credit history");
    recommendations.push("Start building credit with starter net-30 vendors");
  }
  
  if (businessAge < 2) {
    factors.push("New business (less than 2 years)");
    recommendations.push("Focus on establishing business credit early");
  }
  
  if (revenue < 100000) {
    factors.push("Revenue below $100K");
    recommendations.push("Document and track all revenue streams");
  }
  
  if (overallScore >= 70) {
    factors.push("Strong credit profile");
    recommendations.push("You're ready for advanced vendor credit lines");
  }
  
  return {
    overallScore,
    complianceScore,
    creditHistoryScore,
    businessAgeScore,
    revenueScore,
    factors,
    recommendations,
    tier,
  };
}

export const creditRouter = router({
  uploadReport: protectedProcedure
    .input(
      z.object({
        businessProfileId: z.number(),
        reportType: z.enum(["dun_bradstreet", "experian", "equifax", "manual"]),
        reportData: z.string(),
        creditScore: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const businessProfile = await db.getBusinessProfileById(
        input.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      // Analyze the report using AI
      const analysis = await analyzeCreditReport(
        input.reportData,
        businessProfile
      );

      // Store credit report
      const result = await db.createCreditReport({
        businessProfileId: input.businessProfileId,
        reportType: input.reportType,
        creditScore: input.creditScore || analysis.creditScore,
        analysisData: JSON.stringify(analysis),
        fileUrl: null,
        fileKey: null,
        paymentHistory: null,
        creditUtilization: null,
        publicRecords: null,
        tradelines: null,
      });

      return {
        success: true,
        reportId: result.insertId,
        analysis,
      };
    }),

  getReports: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      return db.getCreditReportsByBusinessId(input.businessProfileId);
    }),

  calculateReadiness: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .mutation(async ({ input }) => {
      const businessProfile = await db.getBusinessProfileById(
        input.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      // Get latest compliance scan
      const complianceScan = await db.getLatestComplianceScan(
        input.businessProfileId
      );

      // Get latest credit report
      const creditReport = await db.getLatestCreditReport(
        input.businessProfileId
      );

      // Calculate readiness score
      const readiness = await calculateCreditReadinessScore(
        businessProfile,
        complianceScan,
        creditReport
      );

      // Store readiness score
      const result = await db.createCreditReadiness({
        businessProfileId: input.businessProfileId,
        overallScore: readiness.overallScore,
        complianceScore: readiness.complianceScore,
        creditHistoryScore: readiness.creditHistoryScore,
        businessAgeScore: readiness.businessAgeScore,
        revenueScore: readiness.revenueScore,
        factors: JSON.stringify(readiness.factors),
        recommendations: JSON.stringify(readiness.recommendations),
        tier: readiness.tier,
      });

      return {
        success: true,
        readinessId: result.insertId,
        ...readiness,
      };
    }),

  getReadiness: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      const readiness = await db.getLatestCreditReadiness(
        input.businessProfileId
      );
      
      if (!readiness) return null;
      
      return {
        ...readiness,
        factors: readiness.factors ? JSON.parse(readiness.factors) : [],
        recommendations: readiness.recommendations
          ? JSON.parse(readiness.recommendations)
          : [],
      };
    }),

  recordApproval: protectedProcedure
    .input(
      z.object({
        businessProfileId: z.number(),
        vendorId: z.number(),
        status: z.enum(["pending", "approved", "rejected", "in_progress"]),
        creditLimit: z.number().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const result = await db.createVendorApproval({
        businessProfileId: input.businessProfileId,
        vendorId: input.vendorId,
        status: input.status,
        creditLimit: input.creditLimit || null,
        notes: input.notes || null,
        tier: "starter",
        appliedAt: new Date(),
        approvedAt: input.status === "approved" ? new Date() : null,
      });

      return {
        success: true,
        approvalId: result.insertId,
      };
    }),

  getApprovals: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      return db.getVendorApprovalsByBusinessId(input.businessProfileId);
    }),

  updateApproval: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "approved", "rejected", "in_progress"]),
        creditLimit: z.number().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...updates } = input;
      
      const updateData: any = {
        status: updates.status,
      };
      
      if (updates.creditLimit) updateData.creditLimit = updates.creditLimit;
      if (updates.notes) updateData.notes = updates.notes;
      if (updates.status === "approved") updateData.approvedAt = new Date();
      
      await db.updateVendorApproval(id, updateData);
      
      return { success: true };
    }),
});
