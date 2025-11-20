import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-compliance",
    email: "compliance@example.com",
    name: "Compliance Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("compliance.scan", () => {
  it("runs compliance scan and returns success with scanId", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // First create a business profile
    await caller.business.create({
      businessName: "Scan Test Business",
      entityType: "LLC",
      industry: "Retail",
      state: "NY",
      city: "New York",
      naicsCode: "445110",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      // Run compliance scan
      const result = await caller.compliance.scan({
        businessProfileId: businessId,
      });

      expect(result.success).toBe(true);
      expect(result.scanId).toBeDefined();
      expect(typeof result.scanId).toBe("number");
    }
  }, 60000); // Increase timeout for AI processing

  it("generates compliance items with proper structure", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a business with detailed information
    await caller.business.create({
      businessName: "Detailed Compliance Test",
      entityType: "C-Corporation",
      industry: "Healthcare",
      state: "CA",
      city: "Los Angeles",
      naicsCode: "621111",
      employeeCount: 25,
      annualRevenue: 2000000,
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      // Run compliance scan
      const scanResult = await caller.compliance.scan({
        businessProfileId: businessId,
      });

      expect(scanResult.success).toBe(true);

      // Retrieve the scan results
      const latestScan = await caller.compliance.getLatest({
        businessProfileId: businessId,
      });

      expect(latestScan).toBeDefined();
      expect(latestScan?.overallScore).toBeGreaterThanOrEqual(0);
      expect(latestScan?.overallScore).toBeLessThanOrEqual(100);
      expect(latestScan?.federalScore).toBeDefined();
      expect(latestScan?.stateScore).toBeDefined();
      expect(latestScan?.localScore).toBeDefined();
      expect(latestScan?.recommendations).toBeDefined();
      expect(Array.isArray(latestScan?.items)).toBe(true);
    }
  }, 60000);
});

describe("compliance.getLatest", () => {
  it("returns null when no scan exists", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a business without running scan
    await caller.business.create({
      businessName: "No Scan Business",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      const result = await caller.compliance.getLatest({
        businessProfileId: businessId,
      });

      expect(result).toBeNull();
    }
  });

  it("returns scan with items when scan exists", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create business and run scan
    await caller.business.create({
      businessName: "Has Scan Business",
      entityType: "LLC",
      state: "TX",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      await caller.compliance.scan({
        businessProfileId: businessId,
      });

      const result = await caller.compliance.getLatest({
        businessProfileId: businessId,
      });

      expect(result).toBeDefined();
      expect(result?.overallScore).toBeDefined();
      expect(Array.isArray(result?.items)).toBe(true);
    }
  }, 60000);
});

describe("compliance.getHistory", () => {
  it("returns array of scans for a business", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await caller.business.create({
      businessName: "History Test Business",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      const result = await caller.compliance.getHistory({
        businessProfileId: businessId,
      });

      expect(Array.isArray(result)).toBe(true);
    }
  });
});
