"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ArrowRight,
  X,
  UserPlus,
  Phone,
  Mail,
  ExternalLink,
} from "lucide-react";
import {
  B2C_CATEGORIES,
  B2C_CATEGORY_STYLES,
  B2C_OUTREACH_STYLES,
  B2C_STATUSES,
} from "@/config/constants";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  createB2CContact,
  updateB2CContact,
  updateB2CStatus,
  deleteB2CContact,
} from "@/features/b2c/actions";
import type { B2CRow } from "@/features/b2c/types";

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function B2CTable({
  workspaceId,
  rows,
}: {
  workspaceId: number;
  rows: B2CRow[];
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [localStatus, setLocalStatus] = useState<Record<number, string>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [editingRow, setEditingRow] = useState<B2CRow | null>(null);
  const [deletingRow, setDeletingRow] = useState<B2CRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const getStatus = (row: B2CRow) => localStatus[row.id] ?? row.outreachStatus;

  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (categoryFilter !== "All" && (r.program || "Other") !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = [
          r.fullName,
          r.phone,
          r.email,
          r.location,
          r.organization,
          r.program,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, search, categoryFilter]);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of baseFiltered) {
      const s = localStatus[r.id] ?? r.outreachStatus;
      map[s] = (map[s] ?? 0) + 1;
    }
    return map;
  }, [baseFiltered, localStatus]);

  const filtered = useMemo(() => {
    if (statusFilter === "All") return baseFiltered;
    return baseFiltered.filter(
      (r) => (localStatus[r.id] ?? r.outreachStatus) === statusFilter
    );
  }, [baseFiltered, statusFilter, localStatus]);

  return (
    <div className="space-y-4">
      {/* Filter Bar + Add Button */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email, location..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-[#4500A0] focus:outline-none"
          >
            <option value="All">All categories</option>
            {B2C_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <span className="text-xs font-medium text-gray-500 tabular-nums">
            {filtered.length} of {rows.length}
          </span>

          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add person
          </button>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto border-t border-gray-100 pt-3 pb-0.5">
          {(["All", ...B2C_STATUSES] as const).map((s) => {
            const active = statusFilter === s;
            const count = s === "All" ? baseFiltered.length : (statusCounts[s] ?? 0);
            const muted = !active && count === 0 && s !== "All";
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "border-[#4500A0] bg-[#4500A0] text-white"
                    : muted
                      ? "border-gray-200/70 bg-gray-50/70 text-gray-400 hover:border-gray-300 hover:text-gray-600"
                      : "border-gray-200 bg-white text-gray-700 hover:border-[#4500A0]/40 hover:bg-[#FAF8FF]"
                }`}
              >
                <span>{s}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : muted
                        ? "bg-gray-100 text-gray-400"
                        : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {(showAdd || editingRow) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => {
              setShowAdd(false);
              setEditingRow(null);
            }}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3ECFF] text-[#4500A0]">
                  <UserPlus className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-semibold text-gray-900">
                  {editingRow ? "Edit person" : "Add person"}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setShowAdd(false);
                  setEditingRow(null);
                }}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                if (editingRow) {
                  await updateB2CContact(fd);
                  setEditingRow(null);
                } else {
                  await createB2CContact(fd);
                  setShowAdd(false);
                }
              }}
              className="space-y-3"
            >
              <input type="hidden" name="workspaceId" value={workspaceId} />
              {editingRow && (
                <input type="hidden" name="id" value={editingRow.id} />
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Full name <span className="text-rose-500">*</span>
                </label>
                <input
                  name="fullName"
                  required
                  autoFocus
                  defaultValue={editingRow?.fullName ?? ""}
                  placeholder="e.g. Arun Kumar"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Phone / WhatsApp
                  </label>
                  <input
                    name="phone"
                    defaultValue={editingRow?.phone ?? ""}
                    placeholder="+91 ..."
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Email
                  </label>
                  <input
                    name="email"
                    type="email"
                    defaultValue={editingRow?.email ?? ""}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Group / College
                  </label>
                  <input
                    name="organization"
                    defaultValue={editingRow?.organization ?? ""}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Category
                  </label>
                  <select
                    name="program"
                    defaultValue={editingRow?.program ?? "Student"}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                  >
                    {B2C_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  LinkedIn URL
                </label>
                <input
                  name="linkedinUrl"
                  defaultValue={editingRow?.linkedinUrl ?? ""}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Location
                </label>
                <input
                  name="location"
                  defaultValue={editingRow?.location ?? ""}
                  placeholder="e.g. Erode, Tamil Nadu"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Status
                </label>
                <select
                  name="outreachStatus"
                  defaultValue={
                    editingRow ? getStatus(editingRow) : "Not contacted"
                  }
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                >
                  {B2C_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Notes
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editingRow?.notes ?? ""}
                  placeholder="Optional notes..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdd(false);
                    setEditingRow(null);
                  }}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <SubmitButton
                  pendingText={editingRow ? "Saving..." : "Adding..."}
                >
                  {editingRow ? "Save changes" : "Add person"}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deletingRow && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setDeletingRow(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-gray-900">
              Delete contact?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
              This will permanently remove{" "}
              <span className="font-semibold text-gray-800">
                {deletingRow.fullName}
              </span>{" "}
              along with their follow-up history.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingRow(null)}
                className="rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteB2CContact(workspaceId, deletingRow.id);
                    setDeletingRow(null);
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

      {/* Straight-line Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr className="divide-x divide-gray-200">
                <th className="w-14 px-3 py-3 text-center">S.No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="w-28 px-3 py-3 text-center">Actions</th>
                <th className="w-16 px-3 py-3 text-center">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((row, idx) => {
                const status = getStatus(row);
                return (
                  <tr
                    key={row.id}
                    className="group divide-x divide-gray-100 transition hover:bg-[#FAF8FF]"
                  >
                    <td className="px-3 py-3 text-center text-xs font-medium text-gray-500 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/w/${workspaceId}/b2c/${row.id}`}
                        className="font-medium text-gray-900 hover:text-[#4500A0]"
                      >
                        {row.fullName}
                      </Link>
                      {(row.phone || row.email || row.linkedinUrl) && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-400">
                          {row.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {row.phone}
                            </span>
                          )}
                          {row.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {row.email}
                            </span>
                          )}
                          {row.linkedinUrl && (
                            <a
                              href={normalizeUrl(row.linkedinUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#0A66C2] hover:underline"
                            >
                              LinkedIn
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.program ? (
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            B2C_CATEGORY_STYLES[row.program] ??
                            B2C_CATEGORY_STYLES.Other
                          }`}
                        >
                          {row.program}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {row.location ?? "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={status}
                        disabled={isPending}
                        onChange={(e) => {
                          const next = e.target.value;
                          setLocalStatus((prev) => ({
                            ...prev,
                            [row.id]: next,
                          }));
                          startTransition(async () => {
                            await updateB2CStatus(workspaceId, row.id, next);
                          });
                        }}
                        aria-label={`Status for ${row.fullName}`}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer focus:outline-none disabled:opacity-60 ${
                          B2C_OUTREACH_STYLES[status] ??
                          B2C_OUTREACH_STYLES["Not contacted"]
                        }`}
                      >
                        {B2C_STATUSES.map((s) => (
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
                          onClick={() => setEditingRow(row)}
                          title={`Edit ${row.fullName}`}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingRow(row)}
                          title={`Delete ${row.fullName}`}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <Link
                        href={`/w/${workspaceId}/b2c/${row.id}`}
                        aria-label={`Open ${row.fullName}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition group-hover:border-[#4500A0]/40 group-hover:bg-[#F3ECFF] group-hover:text-[#4500A0]"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Link>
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
                    No B2C contacts yet. Click <strong>+ Add person</strong> to
                    get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
