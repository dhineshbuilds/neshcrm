import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { activities, b2bLeads, b2cLeads, meetings } from "@/db/schema";
import { getWorkspaceRole } from "@/lib/workspace-access";
import { isGoogleCalendarConnected } from "@/lib/google-calendar";
import type {
  MeetingItem,
  MeetingTargetOption,
} from "@/features/meetings/types";

export async function getWorkspaceMeetings(
  userId: string,
  workspaceId: number
): Promise<{
  items: MeetingItem[];
  targets: MeetingTargetOption[];
  calendarConnected: boolean;
}> {
  if (!db || !userId || !workspaceId) {
    return { items: [], targets: [], calendarConnected: false };
  }

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) {
    return { items: [], targets: [], calendarConnected: false };
  }

  const [meetingRows, activityRows, b2bRows, b2cRows, calendarConnected] =
    await Promise.all([
    db
      .select()
      .from(meetings)
      .where(eq(meetings.workspaceId, workspaceId))
      .orderBy(asc(meetings.scheduledAt)),
    db
      .select()
      .from(activities)
      .where(
        and(
          eq(activities.workspaceId, workspaceId),
          inArray(activities.type, [
            "online_meeting",
            "onsite_meeting",
            "meeting",
          ])
        )
      )
      .orderBy(desc(activities.activityDate), desc(activities.createdAt)),
    db
      .select({
        id: b2bLeads.id,
        name: b2bLeads.organization,
        contactName: b2bLeads.decisionMaker,
        email: b2bLeads.email,
      })
      .from(b2bLeads)
      .where(eq(b2bLeads.workspaceId, workspaceId))
      .orderBy(asc(b2bLeads.organization)),
    db
      .select({
        id: b2cLeads.id,
        name: b2cLeads.fullName,
        email: b2cLeads.email,
      })
      .from(b2cLeads)
      .where(eq(b2cLeads.workspaceId, workspaceId))
      .orderBy(asc(b2cLeads.fullName)),
    isGoogleCalendarConnected(userId),
  ]);

  const b2bMap = new Map(b2bRows.map((r) => [r.id, r.name]));
  const b2cMap = new Map(b2cRows.map((r) => [r.id, r.name]));

  const resolveEntityName = (
    type: string | null,
    id: number | null
  ): string | null => {
    if (!type || !id) return null;
    if (type === "b2b") return b2bMap.get(id) ?? null;
    if (type === "b2c") return b2cMap.get(id) ?? null;
    return null;
  };

  const scheduled: MeetingItem[] = meetingRows.map((m) => ({
    id: `m-${m.id}`,
    dbId: m.id,
    source: "meeting",
    title: m.title,
    type:
      m.type === "onsite_meeting" ? "onsite_meeting" : "online_meeting",
    scheduledAt: m.scheduledAt.toISOString(),
    locationOrLink: m.locationOrLink,
    attendeeEmail: m.attendeeEmail,
    googleEventId: m.googleEventId,
    entityType:
      m.entityType === "b2b" || m.entityType === "b2c" ? m.entityType : null,
    entityId: m.entityId,
    entityName: resolveEntityName(m.entityType, m.entityId),
    contactName: m.contactName,
    status: m.status,
    notes: m.notes,
  }));

  const logged: MeetingItem[] = activityRows.map((a) => {
    const dt = a.activityDate ?? a.createdAt;
    const isOnsite = a.type === "onsite_meeting";
    return {
      id: `a-${a.id}`,
      dbId: a.id,
      source: "activity",
      title: a.label || (isOnsite ? "On-site Meeting" : "Online Meeting"),
      type: isOnsite ? "onsite_meeting" : "online_meeting",
      scheduledAt: dt.toISOString(),
      locationOrLink: null,
      attendeeEmail: null,
      googleEventId: null,
      entityType:
        a.entityType === "b2b" || a.entityType === "b2c" ? a.entityType : null,
      entityId: a.entityId,
      entityName: resolveEntityName(a.entityType, a.entityId),
      contactName: a.contactName,
      status: "completed",
      notes: a.summary,
    };
  });

  const items = [...scheduled, ...logged].sort(
    (a, b) =>
      new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
  );

  const targets: MeetingTargetOption[] = [
    ...b2bRows.map((r) => ({
      value: `b2b:${r.id}`,
      label: `B2B · ${r.name}`,
      name: r.name,
      entityType: "b2b" as const,
      entityId: r.id,
      contactName: r.contactName,
      email: r.email,
    })),
    ...b2cRows.map((r) => ({
      value: `b2c:${r.id}`,
      label: `B2C · ${r.name}`,
      name: r.name,
      entityType: "b2c" as const,
      entityId: r.id,
      contactName: r.name,
      email: r.email,
    })),
  ];

  return { items, targets, calendarConnected };
}
