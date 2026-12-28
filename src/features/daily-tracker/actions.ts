"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { dailyLogs } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { getWorkspaceRole } from "@/lib/workspace-access";

export interface SaveDailyLogResult {
  ok: boolean;
  error?: string;
  updatedAt?: string;
  id?: number;
}

export async function saveDailyLog(
  workspaceId: number,
  logDate: string,
  summary: string,
  nextPlan: string
): Promise<SaveDailyLogResult> {
  if (!db) {
    return { ok: false, error: "Database not configured." };
  }

  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    return { ok: false, error: "Please sign in first." };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(logDate)) {
    return { ok: false, error: "Invalid date format." };
  }

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role || role === "viewer") {
    return { ok: false, error: "You do not have permission to edit logs." };
  }

  const now = new Date();
  const cleanSummary = summary.trim();
  const cleanNextPlan = nextPlan.trim();

  const existing = await db
    .select({ id: dailyLogs.id })
    .from(dailyLogs)
    .where(
      and(
        eq(dailyLogs.workspaceId, workspaceId),
        eq(dailyLogs.logDate, logDate)
      )
    )
    .limit(1);

  let savedId: number;
  if (existing.length > 0) {
    savedId = existing[0].id;
    await db
      .update(dailyLogs)
      .set({
        summary: cleanSummary,
        nextPlan: cleanNextPlan,
        updatedAt: now,
      })
      .where(eq(dailyLogs.id, savedId));
  } else {
    const [inserted] = await db
      .insert(dailyLogs)
      .values({
        userId,
        workspaceId,
        logDate,
        summary: cleanSummary,
        nextPlan: cleanNextPlan,
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: dailyLogs.id });
    savedId = inserted.id;
  }

  revalidatePath(`/w/${workspaceId}/daily-tracker`);

  return {
    ok: true,
    id: savedId,
    updatedAt: now.toISOString(),
  };
}

export async function deleteDailyLog(
  workspaceId: number,
  logId: number
): Promise<{ ok: boolean; error?: string }> {
  if (!db) {
    return { ok: false, error: "Database not configured." };
  }

  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    return { ok: false, error: "Please sign in first." };
  }

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role || role === "viewer") {
    return { ok: false, error: "You do not have permission to delete logs." };
  }

  await db
    .delete(dailyLogs)
    .where(
      and(eq(dailyLogs.id, logId), eq(dailyLogs.workspaceId, workspaceId))
    );

  revalidatePath(`/w/${workspaceId}/daily-tracker`);
  return { ok: true };
}
