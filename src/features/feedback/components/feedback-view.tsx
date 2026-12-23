"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  MessageSquareWarning,
  Calendar,
  LayoutGrid,
  Table2,
  ExternalLink,
  Lightbulb,
  MessageSquareText,
  User,
  ChevronDown,
} from "lucide-react";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_STYLES,
  FEEDBACK_PRIORITIES,
  FEEDBACK_PRIORITY_STYLES,
  FEEDBACK_SOURCES,
  FEEDBACK_STATUSES,
  FEEDBACK_STATUS_STYLES,
} from "@/config/constants";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  createFeedback,
  updateFeedback,
  updateFeedbackStatus,
  updateFeedbackPriority,
  deleteFeedback,
} from "@/features/feedback/actions";
import type { FeedbackItem } from "@/features/feedback/types";

interface ParsedDescription {
  issue: string;
  suggestion: string | null;
  link: string | null;
  remarks: string | null;
  isStructured: boolean;
}

const SECTION_LABELS = [
  { key: "issue", regex: /^Feedback\s*\/\s*Issue\s*:/i },
  { key: "suggestion", regex: /^Suggested\s+Improvement\s*:/i },
  { key: "link", regex: /^Screenshot\s*\/\s*Link\s*:/i },
  { key: "remarks", regex: /^Manager\s+Remarks\s*:/i },
] as const;

function parseDescription(raw: string): ParsedDescription {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return {
      issue: "",
      suggestion: null,
      link: null,
      remarks: null,
      isStructured: false,
    };
  }

  const lines = trimmed.split(/\r?\n/);
  const buckets: Record<"issue" | "suggestion" | "link" | "remarks", string[]> = {
    issue: [],
    suggestion: [],
    link: [],
    remarks: [],
  };

  let currentKey: "issue" | "suggestion" | "link" | "remarks" | null = null;
  let foundAnyHeader = false;

  for (const line of lines) {
    const matched = SECTION_LABELS.find((s) => s.regex.test(line.trim()));
    if (matched) {
      foundAnyHeader = true;
      currentKey = matched.key;
      const rest = line.trim().replace(matched.regex, "").trim();
      if (rest) buckets[currentKey].push(rest);
      continue;
    }
    if (currentKey) {
      buckets[currentKey].push(line);
    } else {
      buckets.issue.push(line);
    }
  }

  if (!foundAnyHeader) {
    return {
      issue: trimmed,
      suggestion: null,
      link: null,
      remarks: null,
      isStructured: false,
    };
  }

  const clean = (arr: string[]) => arr.join("\n").trim() || null;
  return {
    issue: clean(buckets.issue) ?? "",
    suggestion: clean(buckets.suggestion),
    link: clean(buckets.link),
    remarks: clean(buckets.remarks),
    isStructured: true,
  };
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normalizeUrl(url: string): string {
  const t = url.trim();
  if (/^https?:\/\//i.test(t)) return t;
  return `https://${t}`;
}

function shortLinkLabel(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

const PRIORITY_STRIPE: Record<string, string> = {
  Critical: "bg-rose-500",
  High: "bg-amber-500",
  Medium: "bg-sky-500",
  Low: "bg-gray-300",
};

function InlineSelect({
  value,
  options,
  styleMap,
  disabled,
  ariaLabel,
  onChange,
}: {
  value: string;
  options: readonly string[];
  styleMap: Record<string, string>;
  disabled: boolean;
  ariaLabel: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="relative inline-flex items-center">
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={`appearance-none rounded-full border py-1 pr-6 pl-2.5 text-xs font-medium cursor-pointer transition focus:outline-none focus:ring-2 focus:ring-[#4500A0]/20 disabled:opacity-60 ${
          styleMap[value] ?? "bg-gray-100 text-gray-600 border-gray-200"
        }`}
      >
        {options.map((opt) => (
          <option key={opt} value={opt} className="bg-white text-gray-900">
            {opt}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 opacity-60" />
    </div>
  );
}

export function FeedbackView({
  workspaceId,
  items,
}: {
  workspaceId: number;
  items: FeedbackItem[];
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [localStatus, setLocalStatus] = useState<Record<number, string>>({});
  const [localPriority, setLocalPriority] = useState<Record<number, string>>(
    {}
  );
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<FeedbackItem | null>(null);
  const [viewing, setViewing] = useState<FeedbackItem | null>(null);
  const [deleting, setDeleting] = useState<FeedbackItem | null>(null);
  const [isPending, startTransition] = useTransition();

  const getStatus = (item: FeedbackItem) =>
    localStatus[item.id] ?? item.status;
  const getPriority = (item: FeedbackItem) =>
    localPriority[item.id] ?? item.priority;

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: items.length };
    for (const s of FEEDBACK_STATUSES) counts[s] = 0;
    for (const item of items) {
      const st = localStatus[item.id] ?? item.status;
      counts[st] = (counts[st] ?? 0) + 1;
    }
    return counts;
  }, [items, localStatus]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const status = localStatus[item.id] ?? item.status;
      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "All" && status !== statusFilter) return false;
      if (q) {
        const hay = [
          item.title,
          item.description,
          item.reportedBy,
          item.category,
          item.source,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, categoryFilter, statusFilter, localStatus]);

  const handleStatusChange = (id: number, next: string) => {
    setLocalStatus((prev) => ({ ...prev, [id]: next }));
    startTransition(async () => {
      await updateFeedbackStatus(workspaceId, id, next);
    });
  };

  const handlePriorityChange = (id: number, next: string) => {
    setLocalPriority((prev) => ({ ...prev, [id]: next }));
    startTransition(async () => {
      await updateFeedbackPriority(workspaceId, id, next);
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Toolbar: Status Tabs + Controls */}
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-gray-100/80 p-1">
            {(["All", ...FEEDBACK_STATUSES] as const).map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      active
                        ? "bg-[#F3ECFF] text-[#4500A0]"
                        : "bg-gray-200/70 text-gray-500"
                    }`}
                  >
                    {statusCounts[tab] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-white text-[#4500A0] shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-[#4500A0] shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setShowModal(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add feedback
            </button>
          </div>
        </div>

        {/* Search + Category Row */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search feedback, issue, suggestion, reporter..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="appearance-none rounded-lg border border-gray-200 bg-gray-50 py-2 pr-8 pl-3 text-sm text-gray-700 focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
              >
                <option value="All">All categories</option>
                {FEEDBACK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            </div>

            {(search || categoryFilter !== "All" || statusFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("All");
                  setStatusFilter("All");
                }}
                className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#4500A0] hover:bg-[#F3ECFF] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3ECFF] text-[#4500A0]">
            <MessageSquareWarning className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm font-semibold text-gray-900">
            No matching feedback found
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {items.length === 0
              ? "Record bugs, feature requests, or product observations here."
              : "Try changing your search or status filter."}
          </p>
        </div>
      ) : viewMode === "cards" ? (
        /* Card Grid View */
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const status = getStatus(item);
            const priority = getPriority(item);
            const parsed = parseDescription(item.description);

            return (
              <article
                key={item.id}
                onClick={() => setViewing(item)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-[#4500A0]/40 hover:shadow-md cursor-pointer"
              >
                {/* Priority top accent stripe */}
                <span
                  className={`h-1 w-full ${
                    PRIORITY_STRIPE[priority] ?? "bg-gray-200"
                  }`}
                />

                <div className="flex flex-1 flex-col p-5">
                  {/* Top Meta */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          FEEDBACK_CATEGORY_STYLES[item.category] ??
                          FEEDBACK_CATEGORY_STYLES.Other
                        }`}
                      >
                        {item.category}
                      </span>
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                        {item.source}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                        <Calendar className="h-3 w-3" />
                        {formatShortDate(item.createdAt)}
                      </span>
                    </div>

                    <div
                      className="flex shrink-0 items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(item);
                          setShowModal(true);
                        }}
                        title="Edit feedback"
                        className="rounded-md p-1.5 text-gray-400 transition hover:bg-[#F3ECFF] hover:text-[#4500A0] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(item)}
                        title="Delete feedback"
                        className="rounded-md p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Title & Feedback Body */}
                  <h3 className="mt-3 text-[15px] font-semibold leading-snug text-gray-900 group-hover:text-[#4500A0] transition">
                    {item.title}
                  </h3>

                  {parsed.issue && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                      {parsed.issue}
                    </p>
                  )}

                  {/* Suggested Improvement Callout */}
                  {parsed.suggestion && (
                    <div className="mt-3 flex gap-2 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4500A0]" />
                      <p className="line-clamp-2 text-xs leading-relaxed text-gray-700">
                        {parsed.suggestion}
                      </p>
                    </div>
                  )}

                  {/* Manager Remarks */}
                  {parsed.remarks && (
                    <div className="mt-2.5 flex items-start gap-2 text-xs text-emerald-700">
                      <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <p className="line-clamp-1 font-medium">
                        {parsed.remarks}
                      </p>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="mt-auto pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-2.5 text-xs text-gray-500">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <User className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          <span className="truncate font-medium text-gray-700">
                            {item.reportedBy || "Unassigned"}
                          </span>
                        </span>

                        {parsed.link && (
                          <a
                            href={normalizeUrl(parsed.link)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-[#4500A0] transition hover:bg-[#F3ECFF]"
                          >
                            <span className="max-w-[140px] truncate">
                              {shortLinkLabel(parsed.link)}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <InlineSelect
                          value={priority}
                          options={FEEDBACK_PRIORITIES}
                          styleMap={FEEDBACK_PRIORITY_STYLES}
                          disabled={isPending}
                          ariaLabel={`Priority for ${item.title}`}
                          onChange={(next) =>
                            handlePriorityChange(item.id, next)
                          }
                        />
                        <InlineSelect
                          value={status}
                          options={FEEDBACK_STATUSES}
                          styleMap={FEEDBACK_STATUS_STYLES}
                          disabled={isPending}
                          ariaLabel={`Status for ${item.title}`}
                          onChange={(next) => handleStatusChange(item.id, next)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Clean Table View */
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr className="divide-x divide-gray-200">
                  <th className="w-14 px-3 py-3 text-center">S.No</th>
                  <th className="min-w-[260px] px-4 py-3">Feedback / Issue</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Reported By</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="w-24 px-3 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item, idx) => {
                  const status = getStatus(item);
                  const priority = getPriority(item);
                  const parsed = parseDescription(item.description);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setViewing(item)}
                      className="divide-x divide-gray-100 transition hover:bg-[#FAF8FF] cursor-pointer"
                    >
                      <td className="px-3 py-3.5 text-center text-xs font-medium text-gray-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-gray-900">
                          {item.title}
                        </p>
                        {parsed.issue && (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-gray-500">
                            {parsed.issue}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            FEEDBACK_CATEGORY_STYLES[item.category] ??
                            FEEDBACK_CATEGORY_STYLES.Other
                          }`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                        <div className="font-medium text-gray-800">
                          {item.reportedBy || "—"}
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {item.source} · {formatShortDate(item.createdAt)}
                        </div>
                      </td>
                      <td
                        className="px-4 py-3.5 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <InlineSelect
                          value={priority}
                          options={FEEDBACK_PRIORITIES}
                          styleMap={FEEDBACK_PRIORITY_STYLES}
                          disabled={isPending}
                          ariaLabel={`Priority for ${item.title}`}
                          onChange={(next) =>
                            handlePriorityChange(item.id, next)
                          }
                        />
                      </td>
                      <td
                        className="px-4 py-3.5 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <InlineSelect
                          value={status}
                          options={FEEDBACK_STATUSES}
                          styleMap={FEEDBACK_STATUS_STYLES}
                          disabled={isPending}
                          ariaLabel={`Status for ${item.title}`}
                          onChange={(next) => handleStatusChange(item.id, next)}
                        />
                      </td>
                      <td
                        className="px-3 py-3.5 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setShowModal(true);
                            }}
                            title="Edit feedback"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleting(item)}
                            title="Delete feedback"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Feedback Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => {
              setShowModal(false);
              setEditing(null);
            }}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3ECFF] text-[#4500A0]">
                  <MessageSquareWarning className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-gray-900">
                  {editing ? "Edit feedback" : "Add feedback / issue"}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setShowModal(false);
                  setEditing(null);
                }}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                if (editing) {
                  await updateFeedback(fd);
                } else {
                  await createFeedback(fd);
                }
                setShowModal(false);
                setEditing(null);
              }}
              className="space-y-3"
            >
              <input type="hidden" name="workspaceId" value={workspaceId} />
              {editing && <input type="hidden" name="id" value={editing.id} />}

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Summary / Title <span className="text-rose-500">*</span>
                </label>
                <input
                  name="title"
                  required
                  autoFocus
                  defaultValue={editing?.title ?? ""}
                  placeholder="e.g. Quiz page takes too long to load"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Category
                  </label>
                  <select
                    name="category"
                    defaultValue={editing?.category ?? "Bug"}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {FEEDBACK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Source
                  </label>
                  <select
                    name="source"
                    defaultValue={editing?.source ?? "B2C"}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {FEEDBACK_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Reported by
                  </label>
                  <input
                    name="reportedBy"
                    defaultValue={editing?.reportedBy ?? ""}
                    placeholder="Name or college"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Priority
                  </label>
                  <select
                    name="priority"
                    defaultValue={editing ? getPriority(editing) : "Medium"}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {FEEDBACK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={editing ? getStatus(editing) : "Open"}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {FEEDBACK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Details
                </label>
                <textarea
                  name="description"
                  rows={6}
                  defaultValue={editing?.description ?? ""}
                  placeholder="Describe the feedback, issue, or suggested improvement..."
                  className="w-full min-h-[140px] resize-y rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditing(null);
                  }}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <SubmitButton pendingText="Saving...">
                  {editing ? "Save changes" : "Add feedback"}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Popup */}
      {viewing && (() => {
        const parsed = parseDescription(viewing.description);
        const status = getStatus(viewing);
        const priority = getPriority(viewing);

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
              onClick={() => setViewing(null)}
            />
            <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
              <div
                className={`h-1.5 w-full ${
                  PRIORITY_STRIPE[priority] ?? "bg-gray-200"
                }`}
              />
              <div className="max-h-[82vh] overflow-y-auto p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          FEEDBACK_CATEGORY_STYLES[viewing.category] ??
                          FEEDBACK_CATEGORY_STYLES.Other
                        }`}
                      >
                        {viewing.category}
                      </span>
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                        {viewing.source}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatShortDate(viewing.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold leading-snug text-gray-900">
                      {viewing.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setViewing(null)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Quick Controls Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                  <div className="inline-flex items-center gap-2 text-xs text-gray-600">
                    <User className="h-3.5 w-3.5 text-gray-400" />
                    <span className="font-medium text-gray-800">
                      {viewing.reportedBy || "Unassigned"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <InlineSelect
                      value={priority}
                      options={FEEDBACK_PRIORITIES}
                      styleMap={FEEDBACK_PRIORITY_STYLES}
                      disabled={isPending}
                      ariaLabel={`Priority for ${viewing.title}`}
                      onChange={(next) =>
                        handlePriorityChange(viewing.id, next)
                      }
                    />
                    <InlineSelect
                      value={status}
                      options={FEEDBACK_STATUSES}
                      styleMap={FEEDBACK_STATUS_STYLES}
                      disabled={isPending}
                      ariaLabel={`Status for ${viewing.title}`}
                      onChange={(next) => handleStatusChange(viewing.id, next)}
                    />
                  </div>
                </div>

                {/* Structured Content */}
                <div className="space-y-4">
                  {parsed.issue && (
                    <div>
                      <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                        Feedback / Issue
                      </h4>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                        {parsed.issue}
                      </p>
                    </div>
                  )}

                  {parsed.suggestion && (
                    <div className="rounded-xl border border-purple-100 bg-[#FAF8FF] p-4">
                      <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#4500A0]">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Suggested Improvement
                      </h4>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                        {parsed.suggestion}
                      </p>
                    </div>
                  )}

                  {parsed.remarks && (
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                      <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                        <MessageSquareText className="h-3.5 w-3.5" />
                        Manager Remarks
                      </h4>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-emerald-900">
                        {parsed.remarks}
                      </p>
                    </div>
                  )}

                  {parsed.link && (
                    <div>
                      <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
                        Screenshot / Link
                      </h4>
                      <a
                        href={normalizeUrl(parsed.link)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-[#4500A0] transition hover:border-[#4500A0]/40 hover:bg-[#FAF8FF]"
                      >
                        {parsed.link}
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewing;
                      setViewing(null);
                      setDeleting(target);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewing(null)}
                      className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewing;
                        setViewing(null);
                        setEditing(target);
                        setShowModal(true);
                      }}
                      className="rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Delete Confirm */}
      {deleting && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setDeleting(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-gray-900">
              Delete feedback?
            </h3>
            <p className="mt-1.5 text-xs text-gray-500">
              Permanently delete{" "}
              <strong className="text-gray-800">{deleting.title}</strong>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteFeedback(workspaceId, deleting.id);
                    setDeleting(null);
                  })
                }
                className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
