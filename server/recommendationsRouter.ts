import { protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";

interface VendorMatch {
  vendor: any;
  confidenceScore: number;
  reasoning: string;
  meetsRequirements: boolean;
}

interface FundingMatch {
  opportunity: any;
  confidenceScore: number;
  reasoning: string;
  meetsRequirements: boolean;
}

async function matchVendors(
  businessProfile: any,
  complianceScan: any,
  creditReadiness: any,
  vendors: any[]
): Promise<VendorMatch[]> {
  const matches: VendorMatch[] = [];

  for (const vendor of vendors) {
    // Check hard requirements
    const meetsEin = !vendor.requiresEin || !!businessProfile.ein;
    const meetsCreditScore =
      !vendor.minCreditScore ||
      (creditReadiness?.creditHistoryScore || 0) >= vendor.minCreditScore;
    const meetsBusinessAge =
      !vendor.minMonthsInBusiness ||
      (businessProfile.foundedYear &&
        new Date().getFullYear() - businessProfile.foundedYear >=
          vendor.minMonthsInBusiness / 12);
    const meetsRevenue =
      !vendor.minAnnualRevenue ||
      (businessProfile.annualRevenue || 0) >= vendor.minAnnualRevenue;

    const meetsRequirements =
      meetsEin && meetsCreditScore && meetsBusinessAge && meetsRevenue;

    // Calculate confidence score
    let confidenceScore = 50; // Base score

    if (meetsEin) confidenceScore += 10;
    if (meetsCreditScore) confidenceScore += 20;
    if (meetsBusinessAge) confidenceScore += 10;
    if (meetsRevenue) confidenceScore += 10;

    // Bonus for high compliance
    if (complianceScan && complianceScan.overallScore >= 80) {
      confidenceScore += 10;
    }

    // Cap at 100
    confidenceScore = Math.min(100, confidenceScore);

    // Generate reasoning
    const reasons: string[] = [];
    if (!meetsEin) reasons.push("EIN required");
    if (!meetsCreditScore)
      reasons.push(`Minimum credit score: ${vendor.minCreditScore}`);
    if (!meetsBusinessAge)
      reasons.push(`Minimum ${vendor.minMonthsInBusiness} months in business`);
    if (!meetsRevenue)
      reasons.push(
        `Minimum annual revenue: $${vendor.minAnnualRevenue?.toLocaleString()}`
      );

    if (meetsRequirements) {
      reasons.push("All requirements met");
      if (confidenceScore >= 80) {
        reasons.push("High approval probability");
      }
    }

    matches.push({
      vendor,
      confidenceScore,
      reasoning: reasons.join(". "),
      meetsRequirements,
    });
  }

  // Sort by confidence score
  return matches.sort((a, b) => b.confidenceScore - a.confidenceScore);
}

async function matchFunding(
  businessProfile: any,
  complianceScan: any,
  creditReadiness: any,
  opportunities: any[]
): Promise<FundingMatch[]> {
  const matches: FundingMatch[] = [];

  for (const opp of opportunities) {
    // Check eligibility
    const meetsState =
      !opp.eligibleStates ||
      !businessProfile.state ||
      opp.eligibleStates.includes(businessProfile.state);

    const meetsIndustry =
      !opp.eligibleIndustries ||
      !businessProfile.industry ||
      opp.eligibleIndustries.includes(businessProfile.industry);

    const meetsCreditScore =
      !opp.minCreditScore ||
      (creditReadiness?.creditHistoryScore || 0) >= opp.minCreditScore;

    const meetsRevenueMin =
      !opp.minAnnualRevenue ||
      (businessProfile.annualRevenue || 0) >= opp.minAnnualRevenue;

    const meetsRevenueMax =
      !opp.maxAnnualRevenue ||
      (businessProfile.annualRevenue || 0) <= opp.maxAnnualRevenue;

    const meetsCompliance =
      !opp.requiresCompliance ||
      (complianceScan && complianceScan.overallScore >= 70);

    const meetsRequirements =
      meetsState &&
      meetsIndustry &&
      meetsCreditScore &&
      meetsRevenueMin &&
      meetsRevenueMax &&
      meetsCompliance;

    // Calculate confidence score
    let confidenceScore = 40; // Base score

    if (meetsState) confidenceScore += 10;
    if (meetsIndustry) confidenceScore += 15;
    if (meetsCreditScore) confidenceScore += 15;
    if (meetsRevenueMin && meetsRevenueMax) confidenceScore += 10;
    if (meetsCompliance) confidenceScore += 10;

    // Bonus for grants (easier approval)
    if (opp.type === "grant") confidenceScore += 5;

    confidenceScore = Math.min(100, confidenceScore);

    // Generate reasoning
    const reasons: string[] = [];
    if (!meetsState) reasons.push(`Not available in ${businessProfile.state}`);
    if (!meetsIndustry) reasons.push("Industry not eligible");
    if (!meetsCreditScore)
      reasons.push(`Minimum credit score: ${opp.minCreditScore}`);
    if (!meetsRevenueMin || !meetsRevenueMax)
      reasons.push("Revenue requirements not met");
    if (!meetsCompliance) reasons.push("Compliance requirements not met");

    if (meetsRequirements) {
      reasons.push("All eligibility criteria met");
      if (opp.type === "grant") {
        reasons.push("Grant funding - no repayment required");
      }
    }

    matches.push({
      opportunity: opp,
      confidenceScore,
      reasoning: reasons.join(". "),
      meetsRequirements,
    });
  }

  return matches.sort((a, b) => b.confidenceScore - a.confidenceScore);
}

export const recommendationsRouter = router({
  getVendorRecommendations: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      const businessProfile = await db.getBusinessProfileById(
        input.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      const complianceScan = await db.getLatestComplianceScan(
        input.businessProfileId
      );
      const creditReadiness = await db.getLatestCreditReadiness(
        input.businessProfileId
      );
      const vendors = await db.getAllVendors();

      const matches = await matchVendors(
        businessProfile,
        complianceScan,
        creditReadiness,
        vendors
      );

      return matches;
    }),

  getFundingRecommendations: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      const businessProfile = await db.getBusinessProfileById(
        input.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      const complianceScan = await db.getLatestComplianceScan(
        input.businessProfileId
      );
      const creditReadiness = await db.getLatestCreditReadiness(
        input.businessProfileId
      );
      const opportunities = await db.getAllFundingOpportunities();

      const matches = await matchFunding(
        businessProfile,
        complianceScan,
        creditReadiness,
        opportunities
      );

      return matches;
    }),

  getNextVendor: protectedProcedure
    .input(z.object({ businessProfileId: z.number() }))
    .query(async ({ input }) => {
      const businessProfile = await db.getBusinessProfileById(
        input.businessProfileId
      );
      if (!businessProfile) {
        throw new Error("Business profile not found");
      }

      const complianceScan = await db.getLatestComplianceScan(
        input.businessProfileId
      );
      const creditReadiness = await db.getLatestCreditReadiness(
        input.businessProfileId
      );
      const vendors = await db.getAllVendors();
      const approvals = await db.getVendorApprovalsByBusinessId(
        input.businessProfileId
      );

      // Filter out already applied vendors
      const appliedVendorIds = new Set(approvals.map((a) => a.vendorId));
      const availableVendors = vendors.filter(
        (v) => !appliedVendorIds.has(v.id)
      );

      if (availableVendors.length === 0) {
        return null;
      }

      const matches = await matchVendors(
        businessProfile,
        complianceScan,
        creditReadiness,
        availableVendors
      );

      // Return the top match
      return matches[0] || null;
    }),
});
