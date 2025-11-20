import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Business profiles - stores core business information for compliance analysis
 */
export const businessProfiles = mysqlTable("business_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  businessName: varchar("business_name", { length: 255 }).notNull(),
  ein: varchar("ein", { length: 20 }),
  entityType: varchar("entity_type", { length: 100 }),
  naicsCode: varchar("naics_code", { length: 10 }),
  industry: varchar("industry", { length: 255 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 10 }),
  websiteUrl: varchar("website_url", { length: 500 }),
  phoneNumber: varchar("phone_number", { length: 20 }),
  employeeCount: int("employee_count"),
  annualRevenue: int("annual_revenue"),
  foundedYear: int("founded_year"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type InsertBusinessProfile = typeof businessProfiles.$inferInsert;

/**
 * Compliance scans - stores results of compliance analysis
 */
export const complianceScans = mysqlTable("compliance_scans", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("business_profile_id").notNull(),
  overallScore: int("overall_score").notNull(),
  federalScore: int("federal_score"),
  stateScore: int("state_score"),
  localScore: int("local_score"),
  analysisData: text("analysis_data"),
  recommendations: text("recommendations"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ComplianceScan = typeof complianceScans.$inferSelect;
export type InsertComplianceScan = typeof complianceScans.$inferInsert;

/**
 * Compliance items - individual compliance requirements and their status
 */
export const complianceItems = mysqlTable("compliance_items", {
  id: int("id").autoincrement().primaryKey(),
  scanId: int("scan_id").notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  requirement: text("requirement").notNull(),
  status: mysqlEnum("status", ["compliant", "non_compliant", "partial", "unknown"]).notNull(),
  priority: mysqlEnum("priority", ["critical", "high", "medium", "low"]).notNull(),
  description: text("description"),
  actionSteps: text("action_steps"),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ComplianceItem = typeof complianceItems.$inferSelect;
export type InsertComplianceItem = typeof complianceItems.$inferInsert;

/**
 * Generated documents - stores AI-generated legal documents
 */
export const generatedDocuments = mysqlTable("generated_documents", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("business_profile_id").notNull(),
  documentType: mysqlEnum("document_type", [
    "operating_agreement",
    "bylaws",
    "boir_filing",
    "terms_of_service",
    "privacy_policy",
    "funding_package"
  ]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  pdfUrl: varchar("pdf_url", { length: 500 }),
  fileKey: varchar("file_key", { length: 500 }),
  version: int("version").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type GeneratedDocument = typeof generatedDocuments.$inferSelect;
export type InsertGeneratedDocument = typeof generatedDocuments.$inferInsert;

/**
 * Vendors - catalog of net-30 vendors and business credit builders
 */
export const vendors = mysqlTable("vendors", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }),
  websiteUrl: varchar("website_url", { length: 500 }),
  logoUrl: varchar("logo_url", { length: 500 }),
  minCreditScore: int("min_credit_score"),
  requiresEin: int("requires_ein").default(1),
  requiresBusinessLicense: int("requires_business_license").default(0),
  minMonthsInBusiness: int("min_months_in_business").default(0),
  minAnnualRevenue: int("min_annual_revenue").default(0),
  creditLimit: varchar("credit_limit", { length: 100 }),
  benefits: text("benefits"),
  applicationUrl: varchar("application_url", { length: 500 }),
  isActive: int("is_active").default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Vendor = typeof vendors.$inferSelect;
export type InsertVendor = typeof vendors.$inferInsert;

/**
 * Funding opportunities - grants, loans, and credit lines
 */
export const fundingOpportunities = mysqlTable("funding_opportunities", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  type: mysqlEnum("type", ["grant", "loan", "credit_line", "investment"]).notNull(),
  provider: varchar("provider", { length: 255 }),
  amount: varchar("amount", { length: 100 }),
  minAmount: int("min_amount"),
  maxAmount: int("max_amount"),
  eligibleStates: text("eligible_states"),
  eligibleIndustries: text("eligible_industries"),
  minCreditScore: int("min_credit_score"),
  maxAnnualRevenue: int("max_annual_revenue"),
  minAnnualRevenue: int("min_annual_revenue"),
  requiresCompliance: int("requires_compliance").default(1),
  applicationUrl: varchar("application_url", { length: 500 }),
  deadline: varchar("deadline", { length: 255 }),
  requirements: text("requirements"),
  benefits: text("benefits"),
  isActive: int("is_active").default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type FundingOpportunity = typeof fundingOpportunities.$inferSelect;
export type InsertFundingOpportunity = typeof fundingOpportunities.$inferInsert;

/**
 * Recommendations - stores AI-generated recommendations for businesses
 */
export const recommendations = mysqlTable("recommendations", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("business_profile_id").notNull(),
  itemType: mysqlEnum("item_type", ["vendor", "funding"]).notNull(),
  itemId: int("item_id").notNull(),
  confidenceScore: int("confidence_score").notNull(),
  reasoning: text("reasoning"),
  status: mysqlEnum("status", ["recommended", "applied", "approved", "rejected"]).default("recommended"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export type Recommendation = typeof recommendations.$inferSelect;
export type InsertRecommendation = typeof recommendations.$inferInsert;

/**
 * Credit reports - stores uploaded credit report data
 */
export const creditReports = mysqlTable("credit_reports", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("business_profile_id").notNull(),
  reportType: mysqlEnum("report_type", ["dun_bradstreet", "experian", "equifax", "manual"]).notNull(),
  creditScore: int("credit_score"),
  paymentHistory: text("payment_history"),
  creditUtilization: int("credit_utilization"),
  publicRecords: text("public_records"),
  tradelines: int("tradelines"),
  fileUrl: varchar("file_url", { length: 500 }),
  fileKey: varchar("file_key", { length: 500 }),
  analysisData: text("analysis_data"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export type CreditReport = typeof creditReports.$inferSelect;
export type InsertCreditReport = typeof creditReports.$inferInsert;

/**
 * Vendor approvals - tracks vendor credit applications and approvals
 */
export const vendorApprovals = mysqlTable("vendor_approvals", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("business_profile_id").notNull(),
  vendorId: int("vendor_id").notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "in_progress"]).default("pending"),
  appliedAt: timestamp("applied_at").defaultNow().notNull(),
  approvedAt: timestamp("approved_at"),
  creditLimit: int("credit_limit"),
  notes: text("notes"),
  tier: mysqlEnum("tier", ["starter", "intermediate", "advanced", "expert"]).default("starter"),
});

export type VendorApproval = typeof vendorApprovals.$inferSelect;
export type InsertVendorApproval = typeof vendorApprovals.$inferInsert;

/**
 * Credit readiness - stores calculated credit readiness scores
 */
export const creditReadiness = mysqlTable("credit_readiness", {
  id: int("id").autoincrement().primaryKey(),
  businessProfileId: int("business_profile_id").notNull(),
  overallScore: int("overall_score").notNull(),
  complianceScore: int("compliance_score"),
  creditHistoryScore: int("credit_history_score"),
  businessAgeScore: int("business_age_score"),
  revenueScore: int("revenue_score"),
  factors: text("factors"),
  recommendations: text("recommendations"),
  tier: mysqlEnum("tier", ["starter", "intermediate", "advanced", "expert"]).default("starter"),
  calculatedAt: timestamp("calculated_at").defaultNow().notNull(),
});

export type CreditReadiness = typeof creditReadiness.$inferSelect;
export type InsertCreditReadiness = typeof creditReadiness.$inferInsert;
