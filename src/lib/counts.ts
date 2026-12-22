import { count, and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads, b2cLeads, meetings, notes } from "@/db/schema";

export interface SidebarCounts {
  b2b: number;
  b2c: number;
  meetings: number;
  notes: number;
}

export async function getSidebarCounts(
  workspaceId: number
): Promise<SidebarCounts> {
  if (!db || !workspaceId) {
    return { b2b: 0, b2c: 0, meetings: 0, notes: 0 };
  }

  const [b2bRes, b2cRes, meetingsRes, notesRes] = await Promise.all([
    db
      .select({ value: count() })
      .from(b2bLeads)
      .where(eq(b2bLeads.workspaceId, workspaceId)),
    db
      .select({ value: count() })
      .from(b2cLeads)
      .where(eq(b2cLeads.workspaceId, workspaceId)),
    db
      .select({ value: count() })
      .from(meetings)
      .where(
        and(
          eq(meetings.workspaceId, workspaceId),
          inArray(meetings.status, ["upcoming", "rescheduled"])
        )
      ),
    db
      .select({ value: count() })
      .from(notes)
      .where(eq(notes.workspaceId, workspaceId)),
  ]);

  return {
    b2b: Number(b2bRes[0]?.value ?? 0),
    b2c: Number(b2cRes[0]?.value ?? 0),
    meetings: Number(meetingsRes[0]?.value ?? 0),
    notes: Number(notesRes[0]?.value ?? 0),
  };
}
