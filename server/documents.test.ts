import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-docs",
    email: "docs@example.com",
    name: "Documents Test User",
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

describe("documents.generate", () => {
  it("generates an operating agreement document", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a business profile
    await caller.business.create({
      businessName: "Test LLC for Documents",
      entityType: "LLC",
      state: "CA",
      city: "San Francisco",
      industry: "Technology",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      const result = await caller.documents.generate({
        businessProfileId: businessId,
        documentType: "operating_agreement",
      });

      expect(result.success).toBe(true);
      expect(result.documentId).toBeDefined();
      expect(result.title).toBe("Operating Agreement");
      expect(result.version).toBe(1);
    }
  }, 60000);

  it("generates a terms of service document", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await caller.business.create({
      businessName: "TOS Test Business",
      websiteUrl: "https://example.com",
      industry: "E-commerce",
      state: "NY",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      const result = await caller.documents.generate({
        businessProfileId: businessId,
        documentType: "terms_of_service",
      });

      expect(result.success).toBe(true);
      expect(result.title).toBe("Terms of Service");
    }
  }, 60000);
});

describe("documents.list", () => {
  it("returns list of generated documents for a business", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await caller.business.create({
      businessName: "List Test Business",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      const result = await caller.documents.list({
        businessProfileId: businessId,
      });

      expect(Array.isArray(result)).toBe(true);
    }
  });
});

describe("documents.getById", () => {
  it("retrieves a specific document by ID", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await caller.business.create({
      businessName: "GetById Test Business",
      entityType: "LLC",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      // Generate a document first
      const generated = await caller.documents.generate({
        businessProfileId: businessId,
        documentType: "privacy_policy",
      });

      // Retrieve it
      const doc = await caller.documents.getById({
        id: generated.documentId,
      });

      expect(doc).toBeDefined();
      expect(doc?.title).toBe("Privacy Policy");
      expect(doc?.content).toBeDefined();
      expect(doc?.content.length).toBeGreaterThan(0);
    }
  }, 60000);
});

describe("documents.regenerate", () => {
  it("creates a new version when regenerating a document", async () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    await caller.business.create({
      businessName: "Regenerate Test Business",
      entityType: "Corporation",
      state: "TX",
    });

    const businesses = await caller.business.list();
    const businessId = businesses[businesses.length - 1]?.id;

    if (businessId) {
      // Generate initial document
      const initial = await caller.documents.generate({
        businessProfileId: businessId,
        documentType: "bylaws",
      });

      expect(initial.version).toBe(1);

      // Regenerate
      const regenerated = await caller.documents.regenerate({
        documentId: initial.documentId,
      });

      expect(regenerated.success).toBe(true);
      expect(regenerated.version).toBe(2);
    }
  }, 120000);
});
