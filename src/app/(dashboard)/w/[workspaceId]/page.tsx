import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { b2bLeads, b2cLeads } from "@/db/schema";
import { auth } from "@/lib/auth";
import { B2B_STATUSES } from "@/config/constants";
import { CrmLayout } from "@/components/layout/crm-layout";
import { getWorkspaceById } from "@/features/workspaces/queries";
import {
  Building2,
  Users,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Flame,
} from "lucide-react";

export default async function WorkspaceDashboardPage({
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

  const workspace = await getWorkspaceById(userId, workspaceId);
  if (!workspace) {
    notFound();
  }

  const [b2b, b2c] = db
    ? await Promise.all([
        db
          .select()
          .from(b2bLeads)
          .where(
            and(
              eq(b2bLeads.userId, userId),
              eq(b2bLeads.workspaceId, workspaceId)
            )
          ),
        db
          .select()
          .from(b2cLeads)
          .where(
            and(
              eq(b2cLeads.userId, userId),
              eq(b2cLeads.workspaceId, workspaceId)
            )
          ),
      ])
    : [[], []];

  const base = `/w/${workspaceId}`;
  const b2bVeryHigh = b2b.filter((l) => l.priority === "Very high").length;
  const b2bMissingEmail = b2b.filter((l) => !l.email).length;
  const b2bUnverified = b2b.filter((l) => !l.contactVerified).length;

  const b2cUniqueRegs = new Set(
    b2c.map((l) => l.registerNumber).filter(Boolean)
  ).size;
  const b2cDelivered = b2c.filter(
    (l) => l.outreachStatus === "Delivered"
  ).length;
  const b2cBounced = b2c.filter((l) => l.outreachStatus === "Bounced").length;
  const b2cUnpaid = b2c.filter((l) => l.paymentStatus === "Not Paid").length;
  const b2cDuplicates = b2c.filter((l) => l.isDuplicate).length;

  const pipelineCounts = B2B_STATUSES.map((status) => ({
    status,
    count: b2b.filter((l) => l.status === status).length,
  }));

  const stats = [
    {
      label: "B2B Leads",
      value: b2b.length,
      sub: `${b2b.filter((l) => l.status !== "Not contacted").length} contacted`,
      icon: Building2,
      href: `${base}/b2b`,
      color: "text-[#4500A0] bg-[#F3ECFF]",
    },
    {
      label: "High Priority",
      value: b2bVeryHigh,
      sub: "Very high B2B targets",
      icon: Flame,
      href: `${base}/b2b`,
      color: "text-rose-600 bg-rose-50",
    },
    {
      label: "B2C Contacts",
      value: b2c.length,
      sub: `${b2cUniqueRegs || b2c.length} unique records`,
      icon: Users,
      href: `${base}/b2c`,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Delivered Emails",
      value: b2cDelivered,
      sub: `${b2cBounced} bounced`,
      icon: CheckCircle2,
      href: `${base}/b2c`,
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  const attention = [
    {
      label: "B2B leads missing email",
      count: b2bMissingEmail,
      href: `${base}/b2b`,
    },
    {
      label: "B2B decision-makers unverified",
      count: b2bUnverified,
      href: `${base}/b2b`,
    },
    { label: "B2C unpaid entries", count: b2cUnpaid, href: `${base}/b2c` },
    { label: "B2C bounced emails", count: b2cBounced, href: `${base}/b2c` },
    {
      label: "B2C duplicate rows flagged",
      count: b2cDuplicates,
      href: `${base}/b2c`,
    },
  ];

  return (
    <CrmLayout workspaceId={workspaceId} title="Dashboard">
      <div className="mx-auto max-w-6xl space-y-6">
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

        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900">
                B2B Pipeline
              </h2>
              <Link
                href={`${base}/b2b`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4500A0] hover:underline"
              >
                Open B2B
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {pipelineCounts.map((row) => {
                const pct =
                  b2b.length > 0
                    ? Math.round((row.count / b2b.length) * 100)
                    : 0;
                return (
                  <div key={row.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-gray-700">
                        {row.status}
                      </span>
                      <span className="tabular-nums text-gray-500">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#4500A0] to-[#7C3AED] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-gray-900">
                Needs Attention
              </h2>
            </div>

            <div className="divide-y divide-gray-100">
              {attention.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between py-2.5 text-sm transition hover:text-[#4500A0]"
                >
                  <span className="text-gray-600">{item.label}</span>
                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-gray-800">
                    {item.count}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </CrmLayout>
  );
}
