import {
  pgTable,
  text,
  timestamp,
  integer,
  primaryKey,
  serial,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ── Auth.js Tables ─────────────────────────────────────────────────────────────

export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ]
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [
    primaryKey({
      columns: [vt.identifier, vt.token],
    }),
  ]
);

// ── Multi-Tenant CRM Tables (Scoped by user_id) ───────────────────────────────

export const b2bLeads = pgTable(
  "b2b_leads",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceKey: text("source_key"),
    organization: text("organization").notNull(),
    segment: text("segment").default("Company").notNull(),
    location: text("location"),
    decisionMaker: text("decision_maker"),
    designation: text("designation"),
    linkedinUrl: text("linkedin_url"),
    email: text("email"),
    websiteUrl: text("website_url"),
    emailVerified: boolean("email_verified").default(false).notNull(),
    contactVerified: boolean("contact_verified").default(false).notNull(),
    priority: text("priority").default("Medium").notNull(),
    status: text("status").default("Not contacted").notNull(),
    reasonForTargeting: text("reason_for_targeting"),
    lastContactAt: timestamp("last_contact_at", { mode: "date" }),
    nextFollowupAt: timestamp("next_followup_at", { mode: "date" }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("b2b_leads_user_id_idx").on(table.userId),
    uniqueIndex("b2b_leads_user_source_key_idx").on(
      table.userId,
      table.sourceKey
    ),
  ]
);

export const b2cLeads = pgTable(
  "b2c_leads",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceKey: text("source_key"),
    fullName: text("full_name").notNull(),
    registerNumber: text("register_number"),
    isDuplicate: boolean("is_duplicate").default(false).notNull(),
    email: text("email"),
    phone: text("phone"),
    organizationRaw: text("organization_raw"),
    organization: text("organization"),
    department: text("department"),
    yearOfStudy: text("year_of_study"),
    program: text("program"),
    duration: text("duration"),
    paymentStatus: text("payment_status").default("Not Paid").notNull(),
    emailVerificationStatus: text("email_verification_status")
      .default("Unknown")
      .notNull(),
    outreachStatus: text("outreach_status").default("Not contacted").notNull(),
    gmailMessageId: text("gmail_message_id"),
    lastContactAt: timestamp("last_contact_at", { mode: "date" }),
    nextFollowupAt: timestamp("next_followup_at", { mode: "date" }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("b2c_leads_user_id_idx").on(table.userId),
    uniqueIndex("b2c_leads_user_source_key_idx").on(
      table.userId,
      table.sourceKey
    ),
  ]
);

export const b2bContacts = pgTable(
  "b2b_contacts",
  {
    id: serial("id").primaryKey(),
    b2bLeadId: integer("b2b_lead_id")
      .notNull()
      .references(() => b2bLeads.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role"),
    email: text("email"),
    phone: text("phone"),
    linkedinUrl: text("linkedin_url"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("b2b_contacts_lead_id_idx").on(table.b2bLeadId)]
);

export const activities = pgTable(
  "activities",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    entityType: text("entity_type").notNull(), // "b2b" | "b2c"
    entityId: integer("entity_id").notNull(),
    contactName: text("contact_name"),
    label: text("label"), // e.g. "Initial Contact", "Follow-up 1"
    activityDate: timestamp("activity_date", { mode: "date" }),
    type: text("type").notNull(), // "note" | "call" | "email" | "whatsapp" | "meeting" | "status_change"
    summary: text("summary").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("activities_user_entity_idx").on(
      table.userId,
      table.entityType,
      table.entityId
    ),
  ]
);
