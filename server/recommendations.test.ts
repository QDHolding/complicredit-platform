import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Vendor & Funding Recommendations", () => {
  let testBusinessId: number;

  beforeEach(async () => {
    testBusinessId = 0;
    // Create a test business profile
    const result = await db.createBusinessProfile({
      userId: 1,
      businessName: "Test Business",
      ein: "12-3456789",
      entityType: "LLC",
      industry: "Technology",
      foundedYear: 2020,
      state: "CA",
      city: "San Francisco",
      address: "123 Test St",
      zipCode: "94102",
      phone: "555-0100",
      website: "https://test.com",
      annualRevenue: 500000,
      employeeCount: 10,
    });

    testBusinessId = result.insertId || 1;

    // Create a compliance scan
    try {
      const scanResult = await db.createComplianceScan({
        businessProfileId: testBusinessId,
        overallScore: 85,
        federalScore: 90,
        stateScore: 85,
        localScore: 80,
        summary: "Good compliance status",
        recommendations: "Continue monitoring",
      });
    } catch (e) {
      // Ignore if scan creation fails
    }

    // Create credit readiness
    await db.createCreditReadiness({
      businessProfileId: testBusinessId,
      overallScore: 75,
      complianceScore: 85,
      creditHistoryScore: 70,
      businessAgeScore: 60,
      revenueScore: 80,
      factors: JSON.stringify(["Good compliance", "Moderate credit history"]),
      recommendations: JSON.stringify(["Build more credit history"]),
      tier: "intermediate",
    });
  }, 10000);

  it("should get vendor recommendations", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.recommendations.getVendorRecommendations({
      businessProfileId: testBusinessId,
    });

    expect(result).toBeInstanceOf(Array);
    
    if (result.length > 0) {
      const rec = result[0];
      expect(rec.vendor).toBeDefined();
      expect(rec.vendor.name).toBeDefined();
      expect(rec.confidenceScore).toBeGreaterThanOrEqual(0);
      expect(rec.confidenceScore).toBeLessThanOrEqual(100);
      expect(rec.reasoning).toBeDefined();
      expect(typeof rec.meetsRequirements).toBe("boolean");
    }
  });

  it("should get funding recommendations", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.recommendations.getFundingRecommendations({
      businessProfileId: testBusinessId,
    });

    expect(result).toBeInstanceOf(Array);
    
    if (result.length > 0) {
      const rec = result[0];
      expect(rec.opportunity).toBeDefined();
      expect(rec.opportunity.name).toBeDefined();
      expect(rec.opportunity.type).toMatch(/^(grant|loan|credit_line|investment)$/);
      expect(rec.confidenceScore).toBeGreaterThanOrEqual(0);
      expect(rec.confidenceScore).toBeLessThanOrEqual(100);
      expect(rec.reasoning).toBeDefined();
      expect(typeof rec.meetsRequirements).toBe("boolean");
    }
  });

  it("should get next recommended vendor", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.recommendations.getNextVendor({
      businessProfileId: testBusinessId,
    });

    if (result) {
      expect(result.vendor).toBeDefined();
      expect(result.vendor.name).toBeDefined();
      expect(result.confidenceScore).toBeGreaterThanOrEqual(0);
      expect(result.confidenceScore).toBeLessThanOrEqual(100);
      expect(result.reasoning).toBeDefined();
      expect(typeof result.meetsRequirements).toBe("boolean");
    }
  });

  it("should sort vendors by confidence score", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.recommendations.getVendorRecommendations({
      businessProfileId: testBusinessId,
    });

    if (result.length > 1) {
      // Verify descending order
      for (let i = 0; i < result.length - 1; i++) {
        expect(result[i].confidenceScore).toBeGreaterThanOrEqual(
          result[i + 1].confidenceScore
        );
      }
    }
  });

  it("should filter out already applied vendors from next recommendation", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Get first recommendation
    const firstRec = await caller.recommendations.getNextVendor({
      businessProfileId: testBusinessId,
    });

    if (firstRec) {
      // Record application
      await caller.credit.recordApproval({
        businessProfileId: testBusinessId,
        vendorId: firstRec.vendor.id,
        status: "pending",
      });

      // Get next recommendation - should be different
      const secondRec = await caller.recommendations.getNextVendor({
        businessProfileId: testBusinessId,
      });

      if (secondRec) {
        expect(secondRec.vendor.id).not.toBe(firstRec.vendor.id);
      }
    }
  });

  it("should calculate higher confidence for businesses with good compliance", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.recommendations.getVendorRecommendations({
      businessProfileId: testBusinessId,
    });

    // With 85% compliance score, should have decent confidence scores
    if (result.length > 0) {
      const avgConfidence =
        result.reduce((sum, r) => sum + r.confidenceScore, 0) / result.length;
      expect(avgConfidence).toBeGreaterThan(40); // Should be above baseline
    }
  });

  it("should provide state-specific funding recommendations", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.recommendations.getFundingRecommendations({
      businessProfileId: testBusinessId,
    });

    // Should include opportunities available in CA or all states
    if (result.length > 0) {
      const caOpportunities = result.filter(
        (r) =>
          !r.opportunity.eligibleStates ||
          r.opportunity.eligibleStates.includes("CA") ||
          r.opportunity.eligibleStates.includes("All states")
      );
      expect(caOpportunities.length).toBeGreaterThan(0);
    }
  });
});
