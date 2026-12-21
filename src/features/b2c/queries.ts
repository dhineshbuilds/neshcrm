import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { b2cLeads } from "@/db/schema";
import type { B2CRow } from "@/features/b2c/types";

export async function getB2CContacts(userId: string): Promise<B2CRow[]> {
  if (!db || !userId) return [];

  return db
    .select({
      id: b2cLeads.id,
      fullName: b2cLeads.fullName,
      registerNumber: b2cLeads.registerNumber,
      isDuplicate: b2cLeads.isDuplicate,
      email: b2cLeads.email,
      phone: b2cLeads.phone,
      organization: b2cLeads.organization,
      department: b2cLeads.department,
      yearOfStudy: b2cLeads.yearOfStudy,
      program: b2cLeads.program,
      paymentStatus: b2cLeads.paymentStatus,
      outreachStatus: b2cLeads.outreachStatus,
    })
    .from(b2cLeads)
    .where(eq(b2cLeads.userId, userId))
    .orderBy(asc(b2cLeads.id));
}
