import { count, and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  b2bLeads,
  b2cLeads,
  feedbackItems,
  meetings,
  notes,
} from "@/db/schema";

export interface SidebarCounts {
  b2b: number;
  b2c: number;
  meetings: number;
  notes: number;
  feedback: number;
}

export async function getSidebarCounts(
  workspaceId: number
): Promise<SidebarCounts> {
  if (!db || !workspaceId) {
    return { b2b: 0, b2c: 0, meetings: 0, notes: 0, feedback: 0 };
  }

  const [b2bRes, b2cRes, meetingsRes, notesRes, feedbackRes] = await Promise.all([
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
    db
      .select({ value: count() })
      .from(feedbackItems)
      .where(
        and(
          eq(feedbackItems.workspaceId, workspaceId),
          inArray(feedbackItems.status, ["Open", "In Progress"])
        )
      ),
  ]);

  return {
    b2b: Number(b2bRes[0]?.value ?? 0),
    b2c: Number(b2cRes[0]?.value ?? 0),
    meetings: Number(meetingsRes[0]?.value ?? 0),
    notes: Number(notesRes[0]?.value ?? 0),
    feedback: Number(feedbackRes[0]?.value ?? 0),
  };
}
