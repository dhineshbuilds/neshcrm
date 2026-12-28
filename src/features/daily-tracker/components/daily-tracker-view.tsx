"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  CalendarCheck2,
  Eye,
} from "lucide-react";
import {
  saveDailyLog,
  deleteDailyLog,
} from "@/features/daily-tracker/actions";
import type {
  DailyLogEntry,
  DailyTrackerData,
} from "@/features/daily-tracker/types";

interface DailyTrackerViewProps {
  workspaceId: number;
  data: DailyTrackerData;
}

function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

function formatUpdatedTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

function SummaryContent({ text }: { text: string }) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return <span className="text-gray-400">—</span>;
  }

  const allBullets = lines.every((l) => /^[-*•]\s+/.test(l));
  if (allBullets) {
    return (
      <ul className="list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-gray-700">
        {lines.map((line, i) => (
          <li key={i}>{line.replace(/^[-*•]\s+/, "")}</li>
        ))}
      </ul>
    );
  }

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-gray-700">
      {lines.map((line, i) =>
        /^[-*•]\s+/.test(line) ? (
          <div key={i} className="flex items-start gap-2">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />
            <span>{line.replace(/^[-*•]\s+/, "")}</span>
          </div>
        ) : (
          <p key={i}>{line}</p>
        )
      )}
    </div>
  );
}

export function DailyTrackerView({ workspaceId, data }: DailyTrackerViewProps) {
  const [logs, setLogs] = useState<DailyLogEntry[]>(data.logs);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [showModal, setShowModal] = useState(false);
  const [editingDate, setEditingDate] = useState(data.todayKey);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [nextPlanDraft, setNextPlanDraft] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewing, setViewing] = useState<DailyLogEntry | null>(null);
  const [deleting, setDeleting] = useState<DailyLogEntry | null>(null);
  const [isPending, startTransition] = useTransition();

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const log of logs) {
      if (log.logDate.length >= 7) set.add(log.logDate.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [logs]);

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split("-").map(Number);
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(y, m - 1, 1)));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs
      .filter((log) => {
        if (monthFilter !== "all" && !log.logDate.startsWith(monthFilter)) {
          return false;
        }
        if (!q) return true;
        return `${log.logDate} ${formatShortDate(log.logDate)} ${log.summary} ${log.nextPlan}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) =>
        sortOrder === "newest"
          ? b.logDate.localeCompare(a.logDate)
          : a.logDate.localeCompare(b.logDate)
      );
  }, [logs, search, monthFilter, sortOrder]);

  const openAddModal = () => {
    const existingToday = logs.find((l) => l.logDate === data.todayKey);
    setEditingDate(data.todayKey);
    setSummaryDraft(existingToday?.summary ?? "");
    setNextPlanDraft(existingToday?.nextPlan ?? "");
    setErrorMessage(null);
    setShowModal(true);
  };

  const openEditModal = (log: DailyLogEntry) => {
    setEditingDate(log.logDate);
    setSummaryDraft(log.summary);
    setNextPlanDraft(log.nextPlan);
    setErrorMessage(null);
    setShowModal(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    startTransition(async () => {
      const res = await saveDailyLog(
        workspaceId,
        editingDate,
        summaryDraft,
        nextPlanDraft
      );
      if (!res.ok) {
        setErrorMessage(res.error ?? "Failed to save.");
        return;
      }
      const updatedAt = res.updatedAt ?? new Date().toISOString();
      const cleanSummary = summaryDraft.trim();
      const cleanNextPlan = nextPlanDraft.trim();
      setLogs((prev) => {
        const exists = prev.some((l) => l.logDate === editingDate);
        const next = exists
          ? prev.map((l) =>
              l.logDate === editingDate
                ? {
                    ...l,
                    summary: cleanSummary,
                    nextPlan: cleanNextPlan,
                    updatedAt,
                  }
                : l
            )
          : [
              ...prev,
              {
                id: res.id ?? Date.now(),
                logDate: editingDate,
                summary: cleanSummary,
                nextPlan: cleanNextPlan,
                updatedAt,
              },
            ];
        return next.sort((a, b) => b.logDate.localeCompare(a.logDate));
      });
      setShowModal(false);
    });
  };

  const handleConfirmDelete = () => {
    if (!deleting) return;
    startTransition(async () => {
      const res = await deleteDailyLog(workspaceId, deleting.id);
      if (res.ok) {
        setLogs((prev) => prev.filter((l) => l.id !== deleting.id));
        setDeleting(null);
      }
    });
  };

  return (
    <div className="w-full space-y-4">
      {/* Top Bar (matches Feedback / B2B / B2C) */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search date, summary of work, next plan..."
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
        >
          <option value="all">All months</option>
          {availableMonths.map((ym) => (
            <option key={ym} value={ym}>
              {formatMonthLabel(ym)}
            </option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(e) =>
            setSortOrder(e.target.value === "oldest" ? "oldest" : "newest")
          }
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>

        <span className="text-xs font-medium tabular-nums text-gray-500">
          {filtered.length} of {logs.length}
        </span>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add summary
        </button>
      </div>

      {/* Straight-line Daily Summary Table (matches other CRM sections) */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr className="divide-x divide-gray-200">
                <th className="w-16 px-4 py-3.5 text-center">S.No</th>
                <th className="w-36 whitespace-nowrap px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Summary of Work</th>
                <th className="px-5 py-3.5">Next Plan</th>
                <th className="w-28 px-4 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <CalendarCheck2 className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm font-medium text-gray-700">
                      No daily summaries yet
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      Click &ldquo;Add summary&rdquo; to log today&apos;s work and next plan.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((log, idx) => (
                  <tr
                    key={log.id}
                    className="divide-x divide-gray-100 align-top transition hover:bg-[#FAF8FF]"
                  >
                    <td className="px-4 py-4 text-center text-sm font-medium tabular-nums text-gray-500">
                      {idx + 1}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="text-sm font-semibold text-gray-900">
                        {formatShortDate(log.logDate)}
                      </div>
                      <div className="mt-1 text-xs text-gray-400">
                        {log.logDate === data.todayKey ? (
                          <span className="inline-flex rounded-full bg-[#F3ECFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4500A0]">
                            Today
                          </span>
                        ) : (
                          formatUpdatedTime(log.updatedAt)
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <SummaryContent text={log.summary} />
                    </td>
                    <td className="px-5 py-4 align-top">
                      <SummaryContent text={log.nextPlan} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewing(log)}
                          title="View"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(log)}
                          title="Edit"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-[#F3ECFF] hover:text-[#4500A0] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(log)}
                          title="Delete"
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-gray-900">
                {logs.some((l) => l.logDate === editingDate)
                  ? `Edit Daily Summary — ${formatShortDate(editingDate)}`
                  : "Add Daily Summary"}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={editingDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setEditingDate(nextDate);
                    const existing = logs.find((l) => l.logDate === nextDate);
                    setSummaryDraft(existing?.summary ?? "");
                    setNextPlanDraft(existing?.nextPlan ?? "");
                  }}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Summary of Work
                </label>
                <textarea
                  rows={5}
                  value={summaryDraft}
                  onChange={(e) => setSummaryDraft(e.target.value)}
                  placeholder="Write what you worked on today..."
                  className="w-full resize-y rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm leading-relaxed text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Next Plan
                </label>
                <textarea
                  rows={4}
                  value={nextPlanDraft}
                  onChange={(e) => setNextPlanDraft(e.target.value)}
                  placeholder="Write your plan for tomorrow..."
                  className="w-full resize-y rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm leading-relaxed text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              {errorMessage && (
                <p className="text-xs font-medium text-red-600">{errorMessage}</p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] disabled:opacity-60 cursor-pointer"
                >
                  {isPending ? "Saving..." : "Save summary"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  {formatShortDate(viewing.logDate)}
                </h3>
                <p className="text-[11px] text-gray-400">
                  Updated {formatUpdatedTime(viewing.updatedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Summary of Work
                </p>
                <div className="mt-2">
                  <SummaryContent text={viewing.summary} />
                </div>
              </div>
              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Next Plan
                </p>
                <div className="mt-2">
                  <SummaryContent text={viewing.nextPlan} />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  openEditModal(target);
                }}
                className="rounded-lg bg-[#4500A0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
              >
                Edit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-gray-900">
              Delete summary?
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              This will remove the summary for{" "}
              <span className="font-semibold text-gray-700">
                {formatShortDate(deleting.logDate)}
              </span>
              .
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
