import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { noteFolders, notes } from "@/db/schema";
import { getWorkspaceRole } from "@/lib/workspace-access";
import type { NoteFolderItem, NoteItem } from "@/features/notes/types";

export async function getWorkspaceNotesData(
  userId: string,
  workspaceId: number
): Promise<{
  folders: NoteFolderItem[];
  notes: NoteItem[];
}> {
  if (!db || !userId || !workspaceId) {
    return { folders: [], notes: [] };
  }

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) {
    return { folders: [], notes: [] };
  }

  const [folderRows, noteRows] = await Promise.all([
    db
      .select({
        id: noteFolders.id,
        name: noteFolders.name,
        updatedAt: noteFolders.updatedAt,
      })
      .from(noteFolders)
      .where(eq(noteFolders.workspaceId, workspaceId))
      .orderBy(asc(noteFolders.name)),
    db
      .select({
        id: notes.id,
        folderId: notes.folderId,
        title: notes.title,
        content: notes.content,
        updatedAt: notes.updatedAt,
      })
      .from(notes)
      .where(eq(notes.workspaceId, workspaceId))
      .orderBy(desc(notes.updatedAt)),
  ]);

  const countMap = new Map<number, number>();
  for (const n of noteRows) {
    countMap.set(n.folderId, (countMap.get(n.folderId) ?? 0) + 1);
  }

  return {
    folders: folderRows.map((f) => ({
      id: f.id,
      name: f.name,
      noteCount: countMap.get(f.id) ?? 0,
      updatedAt: f.updatedAt.toISOString(),
    })),
    notes: noteRows.map((n) => ({
      id: n.id,
      folderId: n.folderId,
      title: n.title,
      content: n.content,
      updatedAt: n.updatedAt.toISOString(),
    })),
  };
}
