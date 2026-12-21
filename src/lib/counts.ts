import { count, lte, and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads, b2cLeads } from "@/db/schema";

export interface SidebarCounts {
  b2b: number;
  b2c: number;
  followups: number;
}

export async function getSidebarCounts(
  userId: string,
  workspaceId: number
): Promise<SidebarCounts> {
  if (!db || !userId || !workspaceId) {
    return { b2b: 0, b2c: 0, followups: 0 };
  }

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const [b2bRes, b2cRes, b2bDueRes, b2cDueRes] = await Promise.all([
    db
      .select({ value: count() })
      .from(b2bLeads)
      .where(
        and(eq(b2bLeads.userId, userId), eq(b2bLeads.workspaceId, workspaceId))
      ),
    db
      .select({ value: count() })
      .from(b2cLeads)
      .where(
        and(eq(b2cLeads.userId, userId), eq(b2cLeads.workspaceId, workspaceId))
      ),
    db
      .select({ value: count() })
      .from(b2bLeads)
      .where(
        and(
          eq(b2bLeads.userId, userId),
          eq(b2bLeads.workspaceId, workspaceId),
          isNotNull(b2bLeads.nextFollowupAt),
          lte(b2bLeads.nextFollowupAt, endOfToday)
        )
      ),
    db
      .select({ value: count() })
      .from(b2cLeads)
      .where(
        and(
          eq(b2cLeads.userId, userId),
          eq(b2cLeads.workspaceId, workspaceId),
          isNotNull(b2cLeads.nextFollowupAt),
          lte(b2cLeads.nextFollowupAt, endOfToday)
        )
      ),
  ]);

  return {
    b2b: Number(b2bRes[0]?.value ?? 0),
    b2c: Number(b2cRes[0]?.value ?? 0),
    followups:
      Number(b2bDueRes[0]?.value ?? 0) + Number(b2cDueRes[0]?.value ?? 0),
  };
}
