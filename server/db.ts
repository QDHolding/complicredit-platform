import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  businessProfiles, 
  InsertBusinessProfile,
  complianceScans,
  InsertComplianceScan,
  complianceItems,
  InsertComplianceItem,
  generatedDocuments,
  InsertGeneratedDocument,
  vendors,
  InsertVendor,
  fundingOpportunities,
  InsertFundingOpportunity,
  recommendations,
  InsertRecommendation,
  creditReports,
  InsertCreditReport,
  vendorApprovals,
  InsertVendorApproval,
  creditReadiness,
  InsertCreditReadiness
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Business Profile queries
export async function createBusinessProfile(profile: InsertBusinessProfile) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(businessProfiles).values(profile);
  return result;
}

export async function getBusinessProfilesByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(businessProfiles).where(eq(businessProfiles.userId, userId));
}

export async function getBusinessProfileById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(businessProfiles).where(eq(businessProfiles.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateBusinessProfile(id: number, updates: Partial<InsertBusinessProfile>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(businessProfiles).set(updates).where(eq(businessProfiles.id, id));
}

// Compliance Scan queries
export async function createComplianceScan(scan: InsertComplianceScan) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(complianceScans).values(scan);
  
  // Get the last inserted ID
  const [rows] = await db.execute('SELECT LAST_INSERT_ID() as id');
  const insertedId = (rows as any)[0]?.id;
  
  return { insertId: insertedId };
}

export async function getComplianceScansByBusinessId(businessProfileId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(complianceScans)
    .where(eq(complianceScans.businessProfileId, businessProfileId))
    .orderBy(desc(complianceScans.createdAt));
}

export async function getLatestComplianceScan(businessProfileId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select()
    .from(complianceScans)
    .where(eq(complianceScans.businessProfileId, businessProfileId))
    .orderBy(desc(complianceScans.createdAt))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

// Compliance Item queries
export async function createComplianceItems(items: InsertComplianceItem[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(complianceItems).values(items);
}

export async function getComplianceItemsByScanId(scanId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(complianceItems).where(eq(complianceItems.scanId, scanId));
}

export async function updateComplianceItem(id: number, updates: Partial<InsertComplianceItem>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(complianceItems).set(updates).where(eq(complianceItems.id, id));
}

// Generated Document queries
export async function createGeneratedDocument(doc: InsertGeneratedDocument) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(generatedDocuments).values(doc);
  
  const [rows] = await db.execute('SELECT LAST_INSERT_ID() as id');
  const insertedId = (rows as any)[0]?.id;
  
  return { insertId: insertedId };
}

export async function getGeneratedDocumentsByBusinessId(businessProfileId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(generatedDocuments)
    .where(eq(generatedDocuments.businessProfileId, businessProfileId))
    .orderBy(desc(generatedDocuments.createdAt));
}

export async function getGeneratedDocumentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select()
    .from(generatedDocuments)
    .where(eq(generatedDocuments.id, id))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

export async function getLatestDocumentByType(businessProfileId: number, documentType: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select()
    .from(generatedDocuments)
    .where(
      eq(generatedDocuments.businessProfileId, businessProfileId)
    )
    .orderBy(desc(generatedDocuments.createdAt))
    .limit(1);
  
  return result.find(doc => doc.documentType === documentType);
}

export async function updateGeneratedDocument(id: number, updates: Partial<InsertGeneratedDocument>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(generatedDocuments).set(updates).where(eq(generatedDocuments.id, id));
}

// Vendor queries
export async function getAllVendors() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(vendors).where(eq(vendors.isActive, 1));
}

export async function getVendorById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(vendors).where(eq(vendors.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createVendor(vendor: InsertVendor) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(vendors).values(vendor);
}

// Funding Opportunity queries
export async function getAllFundingOpportunities() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(fundingOpportunities).where(eq(fundingOpportunities.isActive, 1));
}

export async function getFundingOpportunityById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(fundingOpportunities).where(eq(fundingOpportunities.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createFundingOpportunity(opportunity: InsertFundingOpportunity) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(fundingOpportunities).values(opportunity);
}

// Credit Report queries
export async function createCreditReport(report: InsertCreditReport) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(creditReports).values(report);
  
  const [rows] = await db.execute('SELECT LAST_INSERT_ID() as id');
  const insertedId = (rows as any)[0]?.id;
  
  return { insertId: insertedId };
}

export async function getCreditReportsByBusinessId(businessProfileId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(creditReports)
    .where(eq(creditReports.businessProfileId, businessProfileId))
    .orderBy(desc(creditReports.uploadedAt));
}

export async function getLatestCreditReport(businessProfileId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select()
    .from(creditReports)
    .where(eq(creditReports.businessProfileId, businessProfileId))
    .orderBy(desc(creditReports.uploadedAt))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

// Vendor Approval queries
export async function createVendorApproval(approval: InsertVendorApproval) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(vendorApprovals).values(approval);
  
  const [rows] = await db.execute('SELECT LAST_INSERT_ID() as id');
  const insertedId = (rows as any)[0]?.id;
  
  return { insertId: insertedId };
}

export async function getVendorApprovalsByBusinessId(businessProfileId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(vendorApprovals)
    .where(eq(vendorApprovals.businessProfileId, businessProfileId))
    .orderBy(desc(vendorApprovals.appliedAt));
}

export async function updateVendorApproval(id: number, updates: Partial<InsertVendorApproval>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(vendorApprovals).set(updates).where(eq(vendorApprovals.id, id));
}

// Credit Readiness queries
export async function createCreditReadiness(readiness: InsertCreditReadiness) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(creditReadiness).values(readiness);
  
  const [rows] = await db.execute('SELECT LAST_INSERT_ID() as id');
  const insertedId = (rows as any)[0]?.id;
  
  return { insertId: insertedId };
}

export async function getLatestCreditReadiness(businessProfileId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select()
    .from(creditReadiness)
    .where(eq(creditReadiness.businessProfileId, businessProfileId))
    .orderBy(desc(creditReadiness.calculatedAt))
    .limit(1);
  
  return result.length > 0 ? result[0] : undefined;
}

// Recommendation queries
export async function createRecommendation(recommendation: InsertRecommendation) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(recommendations).values(recommendation);
}

export async function getRecommendationsByBusinessId(businessProfileId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(recommendations)
    .where(eq(recommendations.businessProfileId, businessProfileId))
    .orderBy(desc(recommendations.confidenceScore));
}
