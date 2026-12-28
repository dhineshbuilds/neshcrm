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

// ── Workspaces / Organizations (Supabase / Neon style) ─────────────────────────

export const workspaces = pgTable(
  "workspaces",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("workspaces_user_id_idx").on(table.userId),
    uniqueIndex("workspaces_user_slug_idx").on(table.userId, table.slug),
  ]
);

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: serial("id").primaryKey(),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role").default("viewer").notNull(), // "owner" | "admin" | "editor" | "viewer"
    status: text("status").default("pending").notNull(), // "active" | "pending"
    inviteTokenHash: text("invite_token_hash"),
    inviteExpiresAt: timestamp("invite_expires_at", { mode: "date" }),
    acceptedAt: timestamp("accepted_at", { mode: "date" }),
    invitedBy: text("invited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("workspace_members_workspace_id_idx").on(table.workspaceId),
    index("workspace_members_user_id_idx").on(table.userId),
    uniqueIndex("workspace_members_workspace_email_idx").on(
      table.workspaceId,
      table.email
    ),
    uniqueIndex("workspace_members_invite_token_hash_idx").on(
      table.inviteTokenHash
    ),
  ]
);

// ── Workspace-Scoped CRM Tables ────────────────────────────────────────────────

export const b2bLeads = pgTable(
  "b2b_leads",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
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
    index("b2b_leads_workspace_id_idx").on(table.workspaceId),
    uniqueIndex("b2b_leads_workspace_source_key_idx").on(
      table.workspaceId,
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
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    sourceKey: text("source_key"),
    fullName: text("full_name").notNull(),
    registerNumber: text("register_number"),
    isDuplicate: boolean("is_duplicate").default(false).notNull(),
    email: text("email"),
    phone: text("phone"),
    linkedinUrl: text("linkedin_url"),
    location: text("location"),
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
    index("b2c_leads_workspace_id_idx").on(table.workspaceId),
    uniqueIndex("b2c_leads_workspace_source_key_idx").on(
      table.workspaceId,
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
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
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
    index("activities_workspace_entity_idx").on(
      table.workspaceId,
      table.entityType,
      table.entityId
    ),
  ]
);

export const meetings = pgTable(
  "meetings",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").default("online_meeting").notNull(), // "online_meeting" | "onsite_meeting"
    scheduledAt: timestamp("scheduled_at", { mode: "date" }).notNull(),
    locationOrLink: text("location_or_link"),
    attendeeEmail: text("attendee_email"),
    googleEventId: text("google_event_id"),
    entityType: text("entity_type"), // "b2b" | "b2c" | null
    entityId: integer("entity_id"),
    contactName: text("contact_name"),
    status: text("status").default("upcoming").notNull(), // "upcoming" | "completed" | "cancelled" | "rescheduled"
    notes: text("notes"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("meetings_workspace_scheduled_idx").on(
      table.workspaceId,
      table.scheduledAt
    ),
  ]
);

export const noteFolders = pgTable(
  "note_folders",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("note_folders_workspace_id_idx").on(table.workspaceId)]
);

export const notes = pgTable(
  "notes",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    folderId: integer("folder_id")
      .notNull()
      .references(() => noteFolders.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    content: text("content").default("").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("notes_workspace_id_idx").on(table.workspaceId),
    index("notes_folder_id_idx").on(table.folderId),
  ]
);

export const feedbackItems = pgTable(
  "feedback_items",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").default("Bug").notNull(), // "Bug" | "Feature Request" | "UX / Improvement" | "Content" | "Other"
    source: text("source").default("B2C").notNull(), // "B2C" | "B2B" | "Student" | "College" | "Internal"
    reportedBy: text("reported_by"),
    priority: text("priority").default("Medium").notNull(), // "Low" | "Medium" | "High" | "Critical"
    status: text("status").default("Open").notNull(), // "Open" | "In Progress" | "Resolved" | "Closed"
    description: text("description").default("").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("feedback_items_workspace_id_idx").on(table.workspaceId)]
);

export const dailyLogs = pgTable(
  "daily_logs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    workspaceId: integer("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(), // YYYY-MM-DD (IST)
    summary: text("summary").default("").notNull(),
    nextPlan: text("next_plan").default("").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("daily_logs_workspace_id_idx").on(table.workspaceId),
    uniqueIndex("daily_logs_workspace_date_idx").on(
      table.workspaceId,
      table.logDate
    ),
  ]
);
