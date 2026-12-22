import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import {
  Building2,
  Users,
  UserCheck,
  CalendarClock,
  ArrowRight,
  Calendar,
  Clock,
} from "lucide-react";
import { db } from "@/db";
import {
  activities,
  b2bContacts,
  b2bLeads,
  b2cLeads,
  meetings,
} from "@/db/schema";
import { getSession } from "@/lib/auth";
import {
  B2B_STATUSES,
  B2B_STATUS_STYLES,
  B2C_STATUSES,
  B2C_OUTREACH_STYLES,
  CONVERSATION_TYPE_LABELS,
  CONVERSATION_TYPE_STYLES,
} from "@/config/constants";
import { getWorkspaceRole } from "@/lib/workspace-access";

export default async function WorkspaceDashboardPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawId } = await params;
  const workspaceId = Number(rawId);
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    notFound();
  }

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) {
    notFound();
  }

  const [
    b2b,
    b2c,
    peopleCountRes,
    loggedMeetingsRes,
    scheduledMeetingsRes,
    upcomingMeetings,
    recentActivities,
  ] = db
    ? await Promise.all([
        db
          .select({
            id: b2bLeads.id,
            organization: b2bLeads.organization,
            status: b2bLeads.status,
          })
          .from(b2bLeads)
          .where(eq(b2bLeads.workspaceId, workspaceId)),
        db
          .select({
            id: b2cLeads.id,
            fullName: b2cLeads.fullName,
            outreachStatus: b2cLeads.outreachStatus,
          })
          .from(b2cLeads)
          .where(eq(b2cLeads.workspaceId, workspaceId)),
        db
          .select({ value: count() })
          .from(b2bContacts)
          .innerJoin(b2bLeads, eq(b2bContacts.b2bLeadId, b2bLeads.id))
          .where(eq(b2bLeads.workspaceId, workspaceId)),
        db
          .select({ value: count() })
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
          ),
        db
          .select({ value: count() })
          .from(meetings)
          .where(eq(meetings.workspaceId, workspaceId)),
        db
          .select({
            id: meetings.id,
            title: meetings.title,
            type: meetings.type,
            scheduledAt: meetings.scheduledAt,
            contactName: meetings.contactName,
            entityType: meetings.entityType,
            entityId: meetings.entityId,
          })
          .from(meetings)
          .where(
            and(
              eq(meetings.workspaceId, workspaceId),
              inArray(meetings.status, ["upcoming", "rescheduled"])
            )
          )
          .orderBy(asc(meetings.scheduledAt))
          .limit(4),
        db
          .select({
            id: activities.id,
            entityType: activities.entityType,
            entityId: activities.entityId,
            contactName: activities.contactName,
            label: activities.label,
            type: activities.type,
            activityDate: activities.activityDate,
            createdAt: activities.createdAt,
            summary: activities.summary,
          })
          .from(activities)
          .where(eq(activities.workspaceId, workspaceId))
          .orderBy(desc(activities.activityDate), desc(activities.createdAt))
          .limit(6),
      ])
    : [[], [], [{ value: 0 }], [{ value: 0 }], [{ value: 0 }], [], []];

  const base = `/w/${workspaceId}`;
  const b2bPeopleCount = Number(peopleCountRes[0]?.value ?? 0);
  const totalMeetings =
    Number(loggedMeetingsRes[0]?.value ?? 0) +
    Number(scheduledMeetingsRes[0]?.value ?? 0);

  const b2bNameMap = new Map(b2b.map((r) => [r.id, r.organization]));
  const b2cNameMap = new Map(b2c.map((r) => [r.id, r.fullName]));

  const b2bActive = b2b.filter((l) => l.status !== "Not contacted").length;
  const b2cActive = b2c.filter(
    (l) => l.outreachStatus !== "Not contacted"
  ).length;

  const stats = [
    {
      label: "B2B Organizations",
      value: b2b.length,
      sub: `${b2bActive} active`,
      icon: Building2,
      href: `${base}/b2b`,
      color: "text-[#4500A0] bg-[#F3ECFF]",
    },
    {
      label: "B2B People",
      value: b2bPeopleCount,
      sub: "Contacts across orgs",
      icon: UserCheck,
      href: `${base}/b2b`,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "B2C Contacts",
      value: b2c.length,
      sub: `${b2cActive} active`,
      icon: Users,
      href: `${base}/b2c`,
      color: "text-sky-600 bg-sky-50",
    },
    {
      label: "Meetings",
      value: totalMeetings,
      sub: `${upcomingMeetings.length} upcoming`,
      icon: CalendarClock,
      href: `${base}/meetings`,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  const b2bPipeline = B2B_STATUSES.map((status) => ({
    status,
    count: b2b.filter((l) => l.status === status).length,
  })).filter((r) => r.count > 0);

  const b2cPipeline = B2C_STATUSES.map((status) => ({
    status,
    count: b2c.filter((l) => l.outreachStatus === status).length,
  })).filter((r) => r.count > 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-[#4500A0]/30 hover:shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">
                  {stat.label}
                </span>
                <span className={`rounded-lg p-2 ${stat.color}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-gray-900">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-gray-500">{stat.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Main 2-Column Overview */}
      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        {/* Recent Activity */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-gray-900">
              Recent Activity
            </h2>
            <Link
              href={`${base}/b2b`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4500A0] hover:underline"
            >
              View B2B
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-gray-500">
              No activity logged yet. Open any B2B organization or B2C contact
              to add your first entry.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentActivities.map((item) => {
                const isB2B = item.entityType === "b2b";
                const parentName = isB2B
                  ? b2bNameMap.get(item.entityId) ?? "Organization"
                  : b2cNameMap.get(item.entityId) ?? "Contact";
                const href = isB2B
                  ? `${base}/b2b/${item.entityId}`
                  : `${base}/b2c/${item.entityId}`;
                const dateObj = new Date(item.activityDate ?? item.createdAt);
                const formattedDate = dateObj.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                });

                return (
                  <Link
                    key={item.id}
                    href={href}
                    className="block px-5 py-3.5 transition hover:bg-[#FAF8FF]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-semibold text-gray-900">
                          {item.label ||
                            (CONVERSATION_TYPE_LABELS[item.type] ?? item.type)}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            CONVERSATION_TYPE_STYLES[item.type] ??
                            CONVERSATION_TYPE_STYLES.note
                          }`}
                        >
                          {CONVERSATION_TYPE_LABELS[item.type] ?? item.type}
                        </span>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-gray-400 tabular-nums">
                        <Calendar className="h-3 w-3" />
                        {formattedDate}
                      </span>
                    </div>

                    <p className="mt-0.5 text-xs text-gray-500">
                      {parentName}
                      {item.contactName ? ` · ${item.contactName}` : ""}
                    </p>
                    <p className="mt-1 line-clamp-1 text-xs text-gray-600">
                      {item.summary}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Upcoming Meetings + B2B/B2C Status */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900">
                Upcoming Meetings
              </h2>
              <Link
                href={`${base}/meetings`}
                className="text-xs font-medium text-[#4500A0] hover:underline"
              >
                Open
              </Link>
            </div>

            {upcomingMeetings.length === 0 ? (
              <p className="text-xs text-gray-400">
                No upcoming meetings scheduled.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingMeetings.map((m) => {
                  const orgName =
                    m.entityType === "b2b" && m.entityId
                      ? b2bNameMap.get(m.entityId)
                      : m.entityType === "b2c" && m.entityId
                        ? b2cNameMap.get(m.entityId)
                        : null;
                  const dt = new Date(m.scheduledAt);
                  const dateLabel = dt.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  });
                  const timeLabel = dt.toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  });

                  return (
                    <Link
                      key={m.id}
                      href={`${base}/meetings`}
                      className="block rounded-xl border border-gray-100 bg-gray-50/60 p-3 transition hover:border-[#4500A0]/30 hover:bg-[#FAF8FF]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-gray-900">
                          {m.title}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            CONVERSATION_TYPE_STYLES[m.type] ??
                            CONVERSATION_TYPE_STYLES.note
                          }`}
                        >
                          {CONVERSATION_TYPE_LABELS[m.type] ?? m.type}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3 text-gray-400" />
                          {dateLabel}, {timeLabel}
                        </span>
                        {(orgName || m.contactName) && (
                          <span className="truncate">
                            {[orgName, m.contactName]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900">
                  B2B Status
                </h2>
                <Link
                  href={`${base}/b2b`}
                  className="text-xs font-medium text-[#4500A0] hover:underline"
                >
                  Open
                </Link>
              </div>

              {b2bPipeline.length === 0 ? (
                <p className="text-xs text-gray-400">
                  No B2B organizations yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {b2bPipeline.map((row) => (
                    <div
                      key={row.status}
                      className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/50 px-3 py-2"
                    >
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          B2B_STATUS_STYLES[row.status] ??
                          B2B_STATUS_STYLES["Not contacted"]
                        }`}
                      >
                        {row.status}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-gray-900">
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-gray-100 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-900">
                  B2C Status
                </h2>
                <Link
                  href={`${base}/b2c`}
                  className="text-xs font-medium text-[#4500A0] hover:underline"
                >
                  Open
                </Link>
              </div>

              {b2cPipeline.length === 0 ? (
                <p className="text-xs text-gray-400">No B2C contacts yet.</p>
              ) : (
                <div className="space-y-2">
                  {b2cPipeline.map((row) => (
                    <div
                      key={row.status}
                      className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/50 px-3 py-2"
                    >
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          B2C_OUTREACH_STYLES[row.status] ??
                          B2C_OUTREACH_STYLES["Not contacted"]
                        }`}
                      >
                        {row.status}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-gray-900">
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
