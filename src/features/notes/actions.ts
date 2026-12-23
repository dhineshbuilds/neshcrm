"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { requireUserId } from "@/lib/auth";
import { EDIT_ROLES, requireWorkspaceRole } from "@/lib/workspace-access";
import { noteFolders, notes } from "@/db/schema";

function getDatabase() {
  if (!db) {
    throw new Error("Database is not configured");
  }
  return db;
}

// ── Folders ────────────────────────────────────────────────────────────────────

export async function createNoteFolder(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const name = String(formData.get("name") || "").trim();
  if (!workspaceId || !name) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database.insert(noteFolders).values({
    userId,
    workspaceId,
    name,
  });

  revalidatePath(`/w/${workspaceId}/notes`);
}

export async function renameNoteFolder(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const id = Number(formData.get("id"));
  const name = String(formData.get("name") || "").trim();
  if (!workspaceId || !id || !name) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(noteFolders)
    .set({ name, updatedAt: new Date() })
    .where(
      and(eq(noteFolders.id, id), eq(noteFolders.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/notes`);
}

export async function deleteNoteFolder(workspaceId: number, folderId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .delete(noteFolders)
    .where(
      and(
        eq(noteFolders.id, folderId),
        eq(noteFolders.workspaceId, workspaceId)
      )
    );

  revalidatePath(`/w/${workspaceId}/notes`);
}

// ── Notes ──────────────────────────────────────────────────────────────────────

export async function createNote(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const folderId = Number(formData.get("folderId"));
  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "");
  if (!workspaceId || !folderId || !title) return null;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  // Confirm folder belongs to workspace
  const folderRows = await database
    .select({ id: noteFolders.id })
    .from(noteFolders)
    .where(
      and(
        eq(noteFolders.id, folderId),
        eq(noteFolders.workspaceId, workspaceId)
      )
    )
    .limit(1);
  if (!folderRows[0]) return null;

  const [created] = await database
    .insert(notes)
    .values({
      userId,
      workspaceId,
      folderId,
      title,
      content,
    })
    .returning({
      id: notes.id,
      folderId: notes.folderId,
      title: notes.title,
      content: notes.content,
      updatedAt: notes.updatedAt,
    });

  await database
    .update(noteFolders)
    .set({ updatedAt: new Date() })
    .where(eq(noteFolders.id, folderId));

  revalidatePath(`/w/${workspaceId}/notes`);

  return created
    ? {
        id: created.id,
        folderId: created.folderId,
        title: created.title,
        content: created.content,
        updatedAt: created.updatedAt.toISOString(),
      }
    : null;
}

export async function saveNoteContent(
  workspaceId: number,
  id: number,
  title: string,
  content: string
) {
  const userId = await requireUserId();
  const database = getDatabase();

  const cleanTitle = title.trim();
  if (!workspaceId || !id || !cleanTitle) return null;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  const [updated] = await database
    .update(notes)
    .set({ title: cleanTitle, content, updatedAt: new Date() })
    .where(and(eq(notes.id, id), eq(notes.workspaceId, workspaceId)))
    .returning({
      id: notes.id,
      folderId: notes.folderId,
      title: notes.title,
      content: notes.content,
      updatedAt: notes.updatedAt,
    });

  revalidatePath(`/w/${workspaceId}/notes`);

  return updated
    ? {
        id: updated.id,
        folderId: updated.folderId,
        title: updated.title,
        content: updated.content,
        updatedAt: updated.updatedAt.toISOString(),
      }
    : null;
}

export async function updateNote(formData: FormData) {
  const userId = await requireUserId();
  const database = getDatabase();

  const workspaceId = Number(formData.get("workspaceId"));
  const id = Number(formData.get("id"));
  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "");
  if (!workspaceId || !id || !title) return;

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .update(notes)
    .set({ title, content, updatedAt: new Date() })
    .where(and(eq(notes.id, id), eq(notes.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/notes`);
}

export async function deleteNote(workspaceId: number, noteId: number) {
  const userId = await requireUserId();
  const database = getDatabase();

  await requireWorkspaceRole(userId, workspaceId, EDIT_ROLES);

  await database
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.workspaceId, workspaceId)));

  revalidatePath(`/w/${workspaceId}/notes`);
}
