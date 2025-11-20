import { protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import { randomBytes } from "crypto";

const DOCUMENT_TYPES = {
  operating_agreement: "Operating Agreement",
  bylaws: "Corporate Bylaws",
  boir_filing: "BOIR Filing Packet",
  terms_of_service: "Terms of Service",
  privacy_policy: "Privacy Policy",
  funding_package: "Funding Package Documentation",
} as const;

type DocumentType = keyof typeof DOCUMENT_TYPES;

async function generateDocumentContent(
  documentType: DocumentType,
  businessProfile: any
): Promise<{ title: string; content: string }> {
  const prompts: Record<DocumentType, string> = {
    operating_agreement: `Generate a comprehensive Operating Agreement for the following business. This should be a legally sound document suitable for ${businessProfile.entityType || "LLC"}.

Business Information:
- Name: ${businessProfile.businessName}
- Entity Type: ${businessProfile.entityType || "Not specified"}
- State: ${businessProfile.state || "Not specified"}
- Address: ${businessProfile.address || "Not specified"}, ${businessProfile.city || ""}, ${businessProfile.state || ""}
- Industry: ${businessProfile.industry || "Not specified"}

Generate a complete operating agreement with the following sections:
1. Formation and Name
2. Purpose and Powers
3. Members and Ownership
4. Capital Contributions
5. Distributions and Allocations
6. Management and Voting
7. Transfer of Membership Interests
8. Dissolution and Winding Up
9. Miscellaneous Provisions

Format the document professionally with proper legal language. Use markdown formatting.`,

    bylaws: `Generate comprehensive Corporate Bylaws for the following corporation.

Business Information:
- Name: ${businessProfile.businessName}
- Entity Type: ${businessProfile.entityType || "Corporation"}
- State: ${businessProfile.state || "Not specified"}
- Address: ${businessProfile.address || "Not specified"}

Generate complete bylaws with these sections:
1. Corporate Name and Purpose
2. Offices
3. Shareholders
4. Board of Directors
5. Officers
6. Stock Certificates and Transfer
7. Fiscal Year
8. Corporate Seal
9. Amendments
10. Indemnification

Use proper legal formatting and language. Format in markdown.`,

    boir_filing: `Generate a BOIR (Beneficial Ownership Information Report) Filing Packet for FinCEN compliance.

Business Information:
- Name: ${businessProfile.businessName}
- EIN: ${businessProfile.ein || "To be provided"}
- Entity Type: ${businessProfile.entityType || "Not specified"}
- Address: ${businessProfile.address || "Not specified"}
- Formation State: ${businessProfile.state || "Not specified"}

Generate a comprehensive filing packet including:
1. Cover Letter explaining BOIR requirements
2. Checklist of required information
3. Instructions for identifying beneficial owners
4. Form completion guidelines
5. Submission instructions
6. Important deadlines and penalties

Format professionally in markdown.`,

    terms_of_service: `Generate Terms of Service for the following business's website/platform.

Business Information:
- Name: ${businessProfile.businessName}
- Website: ${businessProfile.websiteUrl || "Not specified"}
- Industry: ${businessProfile.industry || "Not specified"}
- State: ${businessProfile.state || "Not specified"}

Generate comprehensive Terms of Service including:
1. Acceptance of Terms
2. Description of Services
3. User Accounts and Registration
4. User Conduct and Prohibited Activities
5. Intellectual Property Rights
6. Disclaimers and Limitations of Liability
7. Indemnification
8. Governing Law and Dispute Resolution
9. Modifications to Terms
10. Contact Information

Use clear, legally sound language. Format in markdown.`,

    privacy_policy: `Generate a Privacy Policy compliant with GDPR, CCPA, and other privacy regulations.

Business Information:
- Name: ${businessProfile.businessName}
- Website: ${businessProfile.websiteUrl || "Not specified"}
- Industry: ${businessProfile.industry || "Not specified"}
- State: ${businessProfile.state || "Not specified"}

Generate a comprehensive Privacy Policy including:
1. Information We Collect
2. How We Use Your Information
3. Information Sharing and Disclosure
4. Data Security
5. Your Rights and Choices
6. Cookies and Tracking Technologies
7. Children's Privacy
8. International Data Transfers
9. Changes to This Policy
10. Contact Us

Ensure compliance with major privacy laws. Format in markdown.`,

    funding_package: `Generate a comprehensive Funding Package Documentation for investor presentations.

Business Information:
- Name: ${businessProfile.businessName}
- Entity Type: ${businessProfile.entityType || "Not specified"}
- Industry: ${businessProfile.industry || "Not specified"}
- Employees: ${businessProfile.employeeCount || "Not specified"}
- Annual Revenue: ${businessProfile.annualRevenue ? `$${businessProfile.annualRevenue.toLocaleString()}` : "Not specified"}
- Founded: ${businessProfile.foundedYear || "Not specified"}

Generate a funding package including:
1. Executive Summary
2. Company Overview
3. Market Analysis
4. Business Model
5. Financial Projections Template
6. Use of Funds
7. Management Team
8. Investment Terms Sheet Template
9. Risk Factors
10. Exit Strategy

Format professionally for investor review. Use markdown.`,
  };

  const prompt = prompts[documentType];

  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content:
          "You are a legal document specialist. Generate comprehensive, professionally formatted legal documents. Use proper legal language and structure. Format all documents in markdown with clear headings and sections.",
      },
      { role: "user", content: prompt },
    ],
  });

  const content =
    typeof response.choices[0]?.message.content === "string"
      ? response.choices[0].message.content
      : JSON.stringify(response.choices[0]?.message.content);

  return {
    title: DOCUMENT_TYPES[documentType],
    content,
  };
}

export const documentRouter = router({
  generate: protectedProcedure
    .input(
      z.object({
        businessProfileId: z.number(),
        documentType: z.enum([
          "operating_agreement",
          "bylaws",
          "boir_filing",
          "terms_of_service",
          "privacy_policy",
          "funding_package",
        ]),
      })
    )
    .mutation(async ({ input }) => {
      const businessProfile = await db.getBusinessProfileById(
        input.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      // Generate document content using AI
      const { title, content } = await generateDocumentContent(
        input.documentType,
        businessProfile
      );

      // Check if document already exists
      const existing = await db.getLatestDocumentByType(
        input.businessProfileId,
        input.documentType
      );

      let version = 1;
      if (existing) {
        version = (existing.version || 1) + 1;
      }

      // Store document in database
      const result = await db.createGeneratedDocument({
        businessProfileId: input.businessProfileId,
        documentType: input.documentType,
        title,
        content,
        version,
        pdfUrl: null,
        fileKey: null,
      });

      return {
        success: true,
        documentId: result.insertId,
        title,
        version,
      };
    }),

  list: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      return db.getGeneratedDocumentsByBusinessId(input.businessProfileId);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getGeneratedDocumentById(input.id);
    }),

  regenerate: protectedProcedure
    .input(z.object({ documentId: z.number() }))
    .mutation(async ({ input }) => {
      const existingDoc = await db.getGeneratedDocumentById(input.documentId);
      if (!existingDoc) {
        throw new Error("Document not found");
      }

      const businessProfile = await db.getBusinessProfileById(
        existingDoc.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      // Regenerate content with updated business information
      const { title, content } = await generateDocumentContent(
        existingDoc.documentType as DocumentType,
        businessProfile
      );

      // Create new version
      const newVersion = (existingDoc.version || 1) + 1;

      const result = await db.createGeneratedDocument({
        businessProfileId: existingDoc.businessProfileId,
        documentType: existingDoc.documentType,
        title,
        content,
        version: newVersion,
        pdfUrl: null,
        fileKey: null,
      });

      return {
        success: true,
        documentId: result.insertId,
        version: newVersion,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      // Note: In production, you might want to soft-delete or archive instead
      const doc = await db.getGeneratedDocumentById(input.id);
      if (doc) {
        // Here we would delete from database
        // For now, just return success
        return { success: true };
      }
      throw new Error("Document not found");
    }),
});
