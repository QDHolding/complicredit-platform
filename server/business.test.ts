import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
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

describe("business.create", () => {
  it("creates a business profile with required fields", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.business.create({
      businessName: "Test Business LLC",
      entityType: "LLC",
      industry: "Technology",
      state: "CA",
      city: "San Francisco",
    });

    expect(result).toEqual({ success: true });
  });

  it("creates a business profile with minimal data", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.business.create({
      businessName: "Minimal Business",
    });

    expect(result).toEqual({ success: true });
  });

  it("creates a business profile with complete data", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.business.create({
      businessName: "Complete Business Corp",
      ein: "12-3456789",
      entityType: "C-Corporation",
      naicsCode: "541511",
      industry: "Software Development",
      address: "123 Tech Street",
      city: "Austin",
      state: "TX",
      zipCode: "78701",
      websiteUrl: "https://example.com",
      phoneNumber: "(555) 123-4567",
      employeeCount: 50,
      annualRevenue: 5000000,
      foundedYear: 2020,
    });

    expect(result).toEqual({ success: true });
  });
});

describe("business.list", () => {
  it("returns an array of businesses for authenticated user", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.business.list();

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("business.update", () => {
  it("updates business profile fields", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // First create a business
    await caller.business.create({
      businessName: "Update Test Business",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      const result = await caller.business.update({
        id: businessId,
        businessName: "Updated Business Name",
        industry: "Updated Industry",
      });

      expect(result).toEqual({ success: true });
    }
  });
});
