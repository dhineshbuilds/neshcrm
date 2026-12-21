import { notFound, redirect } from "next/navigation";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { CalendarClock } from "lucide-react";
import { db } from "@/db";
import { b2bLeads, b2cLeads } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getWorkspaceRole } from "@/lib/workspace-access";
import { CrmLayout } from "@/components/layout/crm-layout";

export default async function WorkspaceFollowupsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await auth();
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

  const [b2b, b2c] = db
    ? await Promise.all([
        db
          .select({
            id: b2bLeads.id,
            name: b2bLeads.organization,
            status: b2bLeads.status,
            due: b2bLeads.nextFollowupAt,
          })
          .from(b2bLeads)
          .where(
            and(
              eq(b2bLeads.workspaceId, workspaceId),
              isNotNull(b2bLeads.nextFollowupAt)
            )
          )
          .orderBy(asc(b2bLeads.nextFollowupAt)),
        db
          .select({
            id: b2cLeads.id,
            name: b2cLeads.fullName,
            status: b2cLeads.outreachStatus,
            due: b2cLeads.nextFollowupAt,
          })
          .from(b2cLeads)
          .where(
            and(
              eq(b2cLeads.workspaceId, workspaceId),
              isNotNull(b2cLeads.nextFollowupAt)
            )
          )
          .orderBy(asc(b2cLeads.nextFollowupAt)),
      ])
    : [[], []];

  const items = [
    ...b2b.map((r) => ({ ...r, type: "B2B" as const })),
    ...b2c.map((r) => ({ ...r, type: "B2C" as const })),
  ].sort((a, b) => (a.due?.getTime() ?? 0) - (b.due?.getTime() ?? 0));

  return (
    <CrmLayout workspaceId={workspaceId} title="Follow-ups">
      <div className="mx-auto max-w-4xl">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <div className="mb-3 rounded-xl bg-[#F3ECFF] p-3 text-[#4500A0]">
              <CalendarClock className="h-6 w-6" />
            </div>
            <h2 className="text-sm font-semibold text-gray-900">
              No follow-ups scheduled yet
            </h2>
            <p className="mt-1 max-w-sm text-xs text-gray-500">
              Once you add follow-up dates to leads in this workspace, they will
              appear here grouped by due date.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100">
            {items.map((item) => (
              <div
                key={`${item.type}-${item.id}`}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <span className="mr-2 rounded bg-[#F3ECFF] px-1.5 py-0.5 text-[10px] font-semibold text-[#4500A0]">
                    {item.type}
                  </span>
                  <span className="font-medium text-gray-900">{item.name}</span>
                </div>
                <span className="text-xs text-gray-500">
                  {item.due?.toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </CrmLayout>
  );
}
