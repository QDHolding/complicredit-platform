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

describe("Credit Builder", () => {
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
  }, 10000);

  it("should upload and analyze credit report", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.credit.uploadReport({
      businessProfileId: testBusinessId,
      reportType: "manual",
      reportData: `
        Business Credit Report
        Credit Score: 75
        Payment History: Good
        Credit Utilization: 30%
        Public Records: None
        Trade Lines: 5
      `,
    });

    expect(result.success).toBe(true);
    expect(result.reportId).toBeGreaterThan(0);
    expect(result.analysis).toBeDefined();
    expect(result.analysis.creditScore).toBeGreaterThan(0);
    expect(result.analysis.factors).toBeInstanceOf(Array);
    expect(result.analysis.recommendations).toBeInstanceOf(Array);
  });

  it("should calculate credit readiness score", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // First upload a credit report
    await caller.credit.uploadReport({
      businessProfileId: testBusinessId,
      reportType: "manual",
      reportData: "Credit Score: 70, Payment History: Good",
      creditScore: 70,
    });

    // Then calculate readiness
    const result = await caller.credit.calculateReadiness({
      businessProfileId: testBusinessId,
    });

    expect(result.success).toBe(true);
    expect(result.readinessId).toBeGreaterThan(0);
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.complianceScore).toBeGreaterThanOrEqual(0);
    expect(result.creditHistoryScore).toBeGreaterThanOrEqual(0);
    expect(result.businessAgeScore).toBeGreaterThanOrEqual(0);
    expect(result.revenueScore).toBeGreaterThanOrEqual(0);
    expect(result.tier).toMatch(/^(starter|intermediate|advanced|expert)$/);
    expect(result.factors).toBeInstanceOf(Array);
    expect(result.recommendations).toBeInstanceOf(Array);
  });

  it("should retrieve credit readiness score", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Calculate readiness first
    await caller.credit.calculateReadiness({
      businessProfileId: testBusinessId,
    });

    // Then retrieve it
    const result = await caller.credit.getReadiness({
      businessProfileId: testBusinessId,
    });

    expect(result).toBeDefined();
    expect(result?.overallScore).toBeGreaterThanOrEqual(0);
    expect(result?.tier).toMatch(/^(starter|intermediate|advanced|expert)$/);
    expect(result?.factors).toBeInstanceOf(Array);
    expect(result?.recommendations).toBeInstanceOf(Array);
  });

  it("should record vendor approval", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.credit.recordApproval({
      businessProfileId: testBusinessId,
      vendorId: 1,
      status: "pending",
      notes: "Applied for credit line",
    });

    expect(result.success).toBe(true);
    expect(result.approvalId).toBeGreaterThan(0);
  });

  it("should retrieve vendor approvals", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Record an approval
    await caller.credit.recordApproval({
      businessProfileId: testBusinessId,
      vendorId: 1,
      status: "pending",
    });

    // Retrieve approvals
    const result = await caller.credit.getApprovals({
      businessProfileId: testBusinessId,
    });

    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].vendorId).toBe(1);
    expect(result[0].status).toBe("pending");
  });

  it("should update vendor approval status", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Record an approval
    const approval = await caller.credit.recordApproval({
      businessProfileId: testBusinessId,
      vendorId: 1,
      status: "pending",
    });

    // Update to approved
    const result = await caller.credit.updateApproval({
      id: approval.approvalId,
      status: "approved",
      creditLimit: 5000,
      notes: "Approved with $5000 limit",
    });

    expect(result.success).toBe(true);

    // Verify the update
    const approvals = await caller.credit.getApprovals({
      businessProfileId: testBusinessId,
    });

    expect(approvals[0].status).toBe("approved");
    expect(approvals[0].creditLimit).toBe(5000);
  });
});
