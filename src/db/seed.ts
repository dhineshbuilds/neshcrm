import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { and, eq } from "drizzle-orm";
import { b2bLeads, b2cLeads, users, workspaces } from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing in .env.local");
}

const seedOwnerEmail = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
if (!seedOwnerEmail) {
  throw new Error(
    "Set SEED_OWNER_EMAIL (e.g. dhineshbuilder@gmail.com) before running seed."
  );
}

const db = drizzle(neon(connectionString));

async function getOwnerAndWorkspace(): Promise<{
  userId: string;
  workspaceId: number;
}> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, seedOwnerEmail!))
    .limit(1);
  if (!rows[0]) {
    throw new Error(`No user found for SEED_OWNER_EMAIL=${seedOwnerEmail}`);
  }
  const userId = rows[0].id;
  const wsRows = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(and(eq(workspaces.userId, userId), eq(workspaces.slug, "my-workspace")))
    .limit(1);

  if (wsRows[0]) {
    return { userId, workspaceId: wsRows[0].id };
  }

  const [created] = await db
    .insert(workspaces)
    .values({ userId, name: "My Workspace", slug: "my-workspace" })
    .returning({ id: workspaces.id });
  return { userId, workspaceId: created.id };
}

const ROOT_DIR = path.resolve(process.cwd(), "..");
const B2B_FILE = path.join(ROOT_DIR, "MyGyan_50_Regional_B2B_Leads.xlsx");
const B2C_FILE = path.join(
  ROOT_DIR,
  "6ixminds Labs - Internship Certificate Registration (Responses).xlsx"
);
const SEND_LOG_FILE = path.join(ROOT_DIR, "email_outreach", "send_log.csv");
const VERIFY_FILE = path.join(
  ROOT_DIR,
  "email_outreach",
  "email_verification_report.csv"
);

const KNOWN_BOUNCES = new Set([
  "bhuvanprabhu7@gmail.com",
  "megavarnan4675@gmail.com",
  "vijaydilli281a@gmail.com",
]);

function cleanValue(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s) return null;
  const lower = s.toLowerCase();
  if (
    lower === "not verified" ||
    lower === "not listed" ||
    lower === "n/a" ||
    lower === "-"
  ) {
    return null;
  }
  return s;
}

function normalizeRegNumber(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") {
    return Math.round(val).toString();
  }
  const s = String(val).trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?[eE]\+?\d+$/.test(s)) {
    return Math.round(Number(s)).toString();
  }
  return s.replace(/\.0$/, "");
}

function normalizePhone(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") {
    return Math.round(val).toString();
  }
  const s = String(val).trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?[eE]\+?\d+$/.test(s)) {
    return Math.round(Number(s)).toString();
  }
  return s.replace(/\.0$/, "");
}

function normalizeOrganization(raw: string | null): string | null {
  if (!raw) return null;
  const letters = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (
    letters.includes("mpn") ||
    letters.includes("nachimuthu") ||
    letters.includes("jagan") ||
    letters.includes("mpnach")
  ) {
    return "MPNMJEC";
  }
  return raw;
}

function parseCsvRows(filePath: string): Record<string, string>[] {
  if (!fs.existsSync(filePath)) return [];
  const wb = XLSX.readFile(filePath, { raw: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
    defval: "",
  });
}

async function seedB2B(userId: string, workspaceId: number) {
  if (!fs.existsSync(B2B_FILE)) {
    console.log("B2B file not found, skipping:", B2B_FILE);
    return;
  }

  const wb = XLSX.readFile(B2B_FILE);
  const sheet = wb.Sheets["Regional leads"] ?? wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
  });

  // Row index 2 is header row: ['ID', 'Organization', 'Segment', ...]
  const headerIdx = rows.findIndex(
    (r) => Array.isArray(r) && String(r[0] ?? "").trim() === "ID"
  );
  if (headerIdx === -1) {
    throw new Error("Could not find header row in B2B sheet");
  }

  let count = 0;
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i] as unknown[];
    const org = cleanValue(r[1]);
    if (!org) continue;

    const idVal = cleanValue(r[0]) ?? String(i);
    const decisionMaker = cleanValue(r[4]);
    const email = cleanValue(r[7]);

    await db
      .insert(b2bLeads)
      .values({
        userId,
        workspaceId,
        sourceKey: `b2b-${idVal}`,
        organization: org,
        segment: cleanValue(r[2]) ?? "Company",
        location: cleanValue(r[3]),
        decisionMaker,
        designation: cleanValue(r[5]),
        linkedinUrl: cleanValue(r[6]),
        email,
        websiteUrl: cleanValue(r[8]),
        emailVerified: false,
        contactVerified: Boolean(decisionMaker),
        priority: cleanValue(r[10]) ?? "Medium",
        status: cleanValue(r[11]) ?? "Not contacted",
        reasonForTargeting: cleanValue(r[9]),
        notes: cleanValue(r[14]),
      })
      .onConflictDoNothing({
        target: [b2bLeads.workspaceId, b2bLeads.sourceKey],
      });

    count++;
  }

  console.log(`B2B seeded: ${count} rows processed`);
}

async function seedB2C(userId: string, workspaceId: number) {
  if (!fs.existsSync(B2C_FILE)) {
    console.log("B2C file not found, skipping:", B2C_FILE);
    return;
  }

  // Load outreach send log keyed by lowercase email
  const sendLogMap = new Map<
    string,
    { status: string; messageId: string | null }
  >();
  for (const row of parseCsvRows(SEND_LOG_FILE)) {
    const email = (row.Email || "").trim().toLowerCase();
    if (!email) continue;
    sendLogMap.set(email, {
      status: (row.Status || "").trim().toUpperCase(),
      messageId: row.MessageID?.trim() || null,
    });
  }

  // Load verification report keyed by lowercase raw email
  const verifyMap = new Map<string, string>();
  for (const row of parseCsvRows(VERIFY_FILE)) {
    const email = (row.RawEmail || "").trim().toLowerCase();
    if (!email) continue;
    verifyMap.set(email, (row.Status || "").trim().toUpperCase());
  }

  const wb = XLSX.readFile(B2C_FILE);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
  });

  const dataRows = rows.slice(1).map((r, idx) => ({
    rowNum: idx + 2,
    cells: r as unknown[],
  }));

  // Count register numbers to flag duplicates
  const regCounts = new Map<string, number>();
  for (const { cells } of dataRows) {
    const fullName = cleanValue(cells[1]);
    if (!fullName) continue;
    const reg = normalizeRegNumber(cells[2]);
    if (reg) {
      regCounts.set(reg, (regCounts.get(reg) ?? 0) + 1);
    }
  }

  let count = 0;
  for (const { rowNum, cells } of dataRows) {
    const fullName = cleanValue(cells[1]);
    if (!fullName) continue;

    const reg = normalizeRegNumber(cells[2]);
    const emailRaw = cleanValue(cells[3]);
    const emailLower = emailRaw?.toLowerCase() ?? "";
    const orgRaw = cleanValue(cells[5]);

    const sendInfo = sendLogMap.get(emailLower);
    const verifyStatusRaw = verifyMap.get(emailLower);

    let emailVerificationStatus = "Unknown";
    if (verifyStatusRaw === "VALID") {
      emailVerificationStatus = "Valid";
    } else if (verifyStatusRaw === "INVALID" || verifyStatusRaw === "TYPO") {
      emailVerificationStatus = "Typo";
    } else if (emailLower.includes("@gamil.com")) {
      emailVerificationStatus = "Typo";
    } else if (emailRaw) {
      emailVerificationStatus = "Valid";
    }

    let outreachStatus = "Not contacted";
    if (KNOWN_BOUNCES.has(emailLower)) {
      outreachStatus = "Bounced";
    } else if (sendInfo?.status === "SENT") {
      outreachStatus = "Delivered";
    } else if (emailVerificationStatus === "Typo") {
      outreachStatus = "Skipped (Typo)";
    }

    const lastContactAt =
      outreachStatus === "Delivered" || outreachStatus === "Bounced"
        ? new Date("2026-12-07T00:00:00.000Z")
        : null;

    await db
      .insert(b2cLeads)
      .values({
        userId,
        workspaceId,
        sourceKey: `b2c-row-${rowNum}`,
        fullName,
        registerNumber: reg,
        isDuplicate: Boolean(reg && (regCounts.get(reg) ?? 0) > 1),
        email: emailRaw,
        phone: normalizePhone(cells[4]),
        organizationRaw: orgRaw,
        organization: normalizeOrganization(orgRaw),
        department: cleanValue(cells[6]),
        yearOfStudy: cleanValue(cells[7]),
        program: cleanValue(cells[8]),
        duration: cleanValue(cells[9]),
        paymentStatus: cleanValue(cells[12]) ?? "Not Paid",
        emailVerificationStatus,
        outreachStatus,
        gmailMessageId: sendInfo?.messageId ?? null,
        lastContactAt,
      })
      .onConflictDoNothing({
        target: [b2cLeads.workspaceId, b2cLeads.sourceKey],
      });

    count++;
  }

  console.log(`B2C seeded: ${count} rows processed`);
}

async function main() {
  const { userId, workspaceId } = await getOwnerAndWorkspace();
  await seedB2B(userId, workspaceId);
  await seedB2C(userId, workspaceId);
  console.log("Seed complete.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
