"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  X,
  MessageSquareWarning,
  Calendar,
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

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search feedback, issue, reporter..."
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
        >
          <option value="All">All categories</option>
          {FEEDBACK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
        >
          <option value="All">All statuses</option>
          {FEEDBACK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <span className="text-xs font-medium text-gray-500 tabular-nums">
          {filtered.length} of {items.length}
        </span>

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

      {/* Straight-line Feedback Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr className="divide-x divide-gray-200">
                <th className="w-14 px-3 py-3 text-center">S.No</th>
                <th className="px-4 py-3">Feedback / Issue</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Reported By</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="w-28 px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((item, idx) => {
                const status = getStatus(item);
                const priority = getPriority(item);

                return (
                  <tr
                    key={item.id}
                    className="divide-x divide-gray-100 transition hover:bg-[#FAF8FF]"
                  >
                    <td className="px-3 py-3 text-center text-xs font-medium text-gray-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{item.title}</p>
                      {item.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          FEEDBACK_CATEGORY_STYLES[item.category] ??
                          FEEDBACK_CATEGORY_STYLES.Other
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                      <div className="font-medium text-gray-800">
                        {item.reportedBy || "—"}
                      </div>
                      <div className="text-[11px] text-gray-400">
                        {item.source} · {formatShortDate(item.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={priority}
                        disabled={isPending}
                        onChange={(e) => {
                          const next = e.target.value;
                          setLocalPriority((prev) => ({
                            ...prev,
                            [item.id]: next,
                          }));
                          startTransition(async () => {
                            await updateFeedbackPriority(
                              workspaceId,
                              item.id,
                              next
                            );
                          });
                        }}
                        aria-label={`Priority for ${item.title}`}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer focus:outline-none disabled:opacity-60 ${
                          FEEDBACK_PRIORITY_STYLES[priority] ??
                          FEEDBACK_PRIORITY_STYLES.Medium
                        }`}
                      >
                        {FEEDBACK_PRIORITIES.map((p) => (
                          <option
                            key={p}
                            value={p}
                            className="bg-white text-gray-900"
                          >
                            {p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={status}
                        disabled={isPending}
                        onChange={(e) => {
                          const next = e.target.value;
                          setLocalStatus((prev) => ({
                            ...prev,
                            [item.id]: next,
                          }));
                          startTransition(async () => {
                            await updateFeedbackStatus(
                              workspaceId,
                              item.id,
                              next
                            );
                          });
                        }}
                        aria-label={`Status for ${item.title}`}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer focus:outline-none disabled:opacity-60 ${
                          FEEDBACK_STATUS_STYLES[status] ??
                          FEEDBACK_STATUS_STYLES.Open
                        }`}
                      >
                        {FEEDBACK_STATUSES.map((s) => (
                          <option
                            key={s}
                            value={s}
                            className="bg-white text-gray-900"
                          >
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(item)}
                          title="View feedback"
                          aria-label={`View ${item.title}`}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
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

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-14 text-center text-sm text-gray-500"
                  >
                    No feedback or issues logged yet. Click{" "}
                    <strong>+ Add feedback</strong> to record one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
              {editing && (
                <input type="hidden" name="id" value={editing.id} />
              )}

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
                    defaultValue={
                      editing ? getPriority(editing) : "Medium"
                    }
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
                  rows={5}
                  defaultValue={editing?.description ?? ""}
                  placeholder="Describe the feedback, issue, or suggested improvement..."
                  className="w-full min-h-[120px] resize-y rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#4500A0] focus:bg-white focus:outline-none"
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
      {viewing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setViewing(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      FEEDBACK_CATEGORY_STYLES[viewing.category] ??
                      FEEDBACK_CATEGORY_STYLES.Other
                    }`}
                  >
                    {viewing.category}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {viewing.source}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-gray-900">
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

            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
              <span>
                <strong className="text-gray-700">Reported by:</strong>{" "}
                {viewing.reportedBy || "—"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                {formatShortDate(viewing.createdAt)}
              </span>
            </div>

            {viewing.description && (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {viewing.description}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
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
      )}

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
