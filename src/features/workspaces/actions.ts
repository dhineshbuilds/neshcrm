"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { workspaces } from "@/db/schema";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "workspace";
}

export async function createWorkspace(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const name = String(formData.get("name") || "").trim();
  if (!name) return;

  const baseSlug = slugify(name);
  const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const [created] = await database
    .insert(workspaces)
    .values({
      userId,
      name,
      slug: uniqueSlug,
    })
    .returning({ id: workspaces.id });

  revalidatePath("/");
  if (created?.id) {
    redirect(`/w/${created.id}`);
  }
}

export async function renameWorkspace(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const name = String(formData.get("name") || "").trim();
  if (!workspaceId || !name) return;

  await database
    .update(workspaces)
    .set({ name, updatedAt: new Date() })
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)));

  revalidatePath("/");
  revalidatePath(`/w/${workspaceId}`);
  revalidatePath(`/w/${workspaceId}/settings`);
}

export async function deleteWorkspace(workspaceId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  if (!workspaceId) return;

  await database
    .delete(workspaces)
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)));

  revalidatePath("/");
  redirect("/");
}
