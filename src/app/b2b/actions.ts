"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { b2bLeads, activities } from "@/db/schema";

async function requireAuth() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
}

export async function createOrganization(formData: FormData) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  const organization = String(formData.get("organization") || "").trim();
  const segment = String(formData.get("segment") || "College").trim();
  const location = String(formData.get("location") || "").trim() || null;
  const status = String(formData.get("status") || "Not contacted").trim();

  if (!organization) return;

  await db.insert(b2bLeads).values({
    organization,
    segment,
    location,
    status,
  });

  revalidatePath("/b2b");
  revalidatePath("/");
}

export async function updateOrganization(formData: FormData) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  const id = Number(formData.get("id"));
  const organization = String(formData.get("organization") || "").trim();
  const segment = String(formData.get("segment") || "College").trim();
  const location = String(formData.get("location") || "").trim() || null;
  const status = String(formData.get("status") || "Not contacted").trim();

  if (!id || !organization) return;

  await db
    .update(b2bLeads)
    .set({
      organization,
      segment,
      location,
      status,
      updatedAt: new Date(),
    })
    .where(eq(b2bLeads.id, id));

  revalidatePath("/b2b");
  revalidatePath(`/b2b/${id}`);
  revalidatePath("/");
}

export async function deleteOrganization(id: number) {
  await requireAuth();
  if (!db) throw new Error("Database not configured");

  await db
    .delete(activities)
    .where(and(eq(activities.entityType, "b2b"), eq(activities.entityId, id)));

  await db.delete(b2bLeads).where(eq(b2bLeads.id, id));

  revalidatePath("/b2b");
  revalidatePath("/");
}
