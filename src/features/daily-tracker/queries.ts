import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { dailyLogs } from "@/db/schema";
import { getWorkspaceRole } from "@/lib/workspace-access";
import type {
  DailyLogEntry,
  DailyTrackerData,
} from "@/features/daily-tracker/types";

const TZ = "Asia/Kolkata";

export function toIstDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "0000";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export async function getDailyTrackerData(
  userId: string,
  workspaceId: number
): Promise<DailyTrackerData> {
  const todayKey = toIstDateKey(new Date());

  if (!db || !userId || !workspaceId) {
    return { todayKey, logs: [] };
  }

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) {
    return { todayKey, logs: [] };
  }

  const rows = await db
    .select({
      id: dailyLogs.id,
      logDate: dailyLogs.logDate,
      summary: dailyLogs.summary,
      nextPlan: dailyLogs.nextPlan,
      updatedAt: dailyLogs.updatedAt,
    })
    .from(dailyLogs)
    .where(eq(dailyLogs.workspaceId, workspaceId))
    .orderBy(desc(dailyLogs.logDate));

  const logs: DailyLogEntry[] = rows.map((r) => ({
    id: r.id,
    logDate: r.logDate,
    summary: r.summary,
    nextPlan: r.nextPlan,
    updatedAt: r.updatedAt.toISOString(),
  }));

  return { todayKey, logs };
}
