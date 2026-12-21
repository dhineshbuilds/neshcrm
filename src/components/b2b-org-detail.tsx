"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  UserPlus,
  Mail,
  Phone,
  Trash2,
  ChevronDown,
  ChevronRight,
  Plus,
  Pencil,
  Check,
  X,
  Calendar,
} from "lucide-react";
import {
  addContact,
  addConversation,
  updateConversation,
  deleteContact,
  deleteConversation,
  updateOrganizationStatus,
} from "@/app/b2b/[id]/actions";

export interface OrgDetail {
  id: number;
  organization: string;
  segment: string;
  location: string | null;
  status: string;
}

export interface ContactItem {
  id: number;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  notes: string | null;
}

export interface ConversationItem {
  id: number;
  contactName: string | null;
  label: string | null;
  activityDate: string | null;
  type: string;
  summary: string;
  createdAt: string;
}

const STATUSES = [
  "Not contacted",
  "Contacted",
  "Replied",
  "Demo scheduled",
  "Trial started",
  "Converted",
];

const CONV_TYPES = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "meeting", label: "Meeting" },
  { value: "note", label: "Note" },
];

const TYPE_BADGE: Record<string, string> = {
  call: "bg-blue-50 text-blue-700",
  email: "bg-purple-50 text-[#4500A0]",
  whatsapp: "bg-emerald-50 text-emerald-700",
  meeting: "bg-amber-50 text-amber-700",
  note: "bg-gray-100 text-gray-700",
};

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function toDateInputValue(iso: string | null, fallbackIso: string) {
  return (iso ?? fallbackIso).slice(0, 10);
}

function formatShortDate(iso: string | null, fallbackIso: string) {
  return new Date(iso ?? fallbackIso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function B2BOrgDetail({
  org,
  contacts,
  conversations,
}: {
  org: OrgDetail;
  contacts: ContactItem[];
  conversations: ConversationItem[];
}) {
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(
    contacts[0]?.id ?? null
  );
  const [addingForId, setAddingForId] = useState<number | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const [status, setStatus] = useState(org.status);
  const [isPending, startTransition] = useTransition();

  const convsByPerson = useMemo(() => {
    const map = new Map<string, ConversationItem[]>();
    for (const c of conversations) {
      const key = c.contactName ?? "";
      const list = map.get(key) ?? [];
      list.push(c);
      map.set(key, list);
    }
    return map;
  }, [conversations]);

  const handleStatusChange = (next: string) => {
    setStatus(next);
    startTransition(async () => {
      await updateOrganizationStatus(org.id, next);
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Clean Header (no extra wrapper box) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/b2b"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-[#4500A0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to B2B
          </Link>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h2 className="text-xl font-bold tracking-tight text-gray-900">
              {org.organization}
            </h2>
            <span className="text-xs text-gray-500">
              {org.segment}
              {org.location ? ` · ${org.location}` : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Organization status"
            value={status}
            disabled={isPending}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:border-[#4500A0] focus:outline-none disabled:opacity-60 cursor-pointer"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAddPerson(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add person
          </button>
        </div>
      </div>

      {/* Add Person Modal */}
      {showAddPerson && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setShowAddPerson(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Add person
                </h3>
                <p className="text-[11px] text-gray-500">{org.organization}</p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowAddPerson(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                await addContact(fd);
                setShowAddPerson(false);
              }}
              className="space-y-3"
            >
              <input type="hidden" name="leadId" value={org.id} />
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Full name <span className="text-rose-500">*</span>
                </label>
                <input
                  name="name"
                  required
                  autoFocus
                  placeholder="e.g. Brinda Govindan"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Role
                  </label>
                  <input
                    name="role"
                    placeholder="e.g. Professor"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Phone / WhatsApp
                  </label>
                  <input
                    name="phone"
                    placeholder="+91 ..."
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Email
                </label>
                <input
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Notes
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Optional notes..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPerson(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
                >
                  Save person
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notion-Style Single Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <tr className="divide-x divide-gray-200">
                <th className="w-10 px-3 py-3 text-center" />
                <th className="w-14 px-3 py-3 text-center">S.No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">
                  Follow-ups
                </th>
                <th className="w-24 px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {contacts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-14 text-center text-sm text-gray-500"
                  >
                    No people yet. Click <strong>+ Add person</strong> to get
                    started.
                  </td>
                </tr>
              ) : (
                contacts.map((person, index) => {
                  const isOpen = expandedId === person.id;
                  const entries = convsByPerson.get(person.name) ?? [];
                  const isAdding = addingForId === person.id;

                  return (
                    <PersonRow
                      key={person.id}
                      serial={index + 1}
                      orgId={org.id}
                      person={person}
                      entries={entries}
                      isOpen={isOpen}
                      isAdding={isAdding}
                      editingEntryId={editingEntryId}
                      isPending={isPending}
                      onToggle={() => {
                        setExpandedId(isOpen ? null : person.id);
                        setAddingForId(null);
                        setEditingEntryId(null);
                      }}
                      onStartAdd={() => {
                        setExpandedId(person.id);
                        setAddingForId(person.id);
                        setEditingEntryId(null);
                      }}
                      onCancelAdd={() => setAddingForId(null)}
                      onEditEntry={(id) => setEditingEntryId(id)}
                      onDeletePerson={() =>
                        startTransition(async () => {
                          await deleteContact(person.id, org.id);
                          if (expandedId === person.id) setExpandedId(null);
                        })
                      }
                      onDeleteEntry={(entryId) =>
                        startTransition(async () => {
                          await deleteConversation(entryId, org.id);
                        })
                      }
                    />
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PersonRow({
  serial,
  orgId,
  person,
  entries,
  isOpen,
  isAdding,
  editingEntryId,
  isPending,
  onToggle,
  onStartAdd,
  onCancelAdd,
  onEditEntry,
  onDeletePerson,
  onDeleteEntry,
}: {
  serial: number;
  orgId: number;
  person: ContactItem;
  entries: ConversationItem[];
  isOpen: boolean;
  isAdding: boolean;
  editingEntryId: number | null;
  isPending: boolean;
  onToggle: () => void;
  onStartAdd: () => void;
  onCancelAdd: () => void;
  onEditEntry: (id: number | null) => void;
  onDeletePerson: () => void;
  onDeleteEntry: (id: number) => void;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={`divide-x divide-gray-100 transition cursor-pointer ${
          isOpen ? "bg-[#FAF8FF]" : "hover:bg-gray-50/70"
        }`}
      >
        <td className="px-3 py-3 text-center text-gray-400">
          {isOpen ? (
            <ChevronDown className="mx-auto h-4 w-4 text-[#4500A0]" />
          ) : (
            <ChevronRight className="mx-auto h-4 w-4" />
          )}
        </td>
        <td className="px-3 py-3 text-center text-xs font-medium text-gray-500 tabular-nums">
          {serial}
        </td>
        <td className="px-4 py-3 font-medium text-gray-900">{person.name}</td>
        <td className="px-4 py-3 text-gray-600">{person.role ?? "—"}</td>
        <td className="px-4 py-3 text-xs text-gray-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {person.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 text-gray-400" />
                {person.phone}
              </span>
            )}
            {person.email && (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3 text-gray-400" />
                {person.email}
              </span>
            )}
            {!person.phone && !person.email && "—"}
          </div>
        </td>
        <td className="px-4 py-3 text-center tabular-nums">
          <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
            {entries.length}
          </span>
        </td>
        <td
          className="px-3 py-3 text-right whitespace-nowrap"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="inline-flex items-center gap-1">
            {person.email && (
              <a
                href={`mailto:${person.email}`}
                title={person.email}
                className="rounded-md p-1.5 text-gray-400 hover:bg-purple-50 hover:text-[#4500A0]"
              >
                <Mail className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              disabled={isPending}
              onClick={onDeletePerson}
              title="Remove person"
              className="rounded-md p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </td>
      </tr>

      {/* Expanded Sub-row: Follow-ups & Conversation Notes */}
      {isOpen && (
        <tr className="bg-gray-50/60">
          <td colSpan={7} className="px-6 py-4">
            <div className="ml-4 space-y-3 border-l-2 border-[#4500A0]/25 pl-5">
              {person.notes && (
                <p className="text-xs text-gray-500">
                  <span className="font-medium text-gray-700">Note:</span>{" "}
                  {person.notes}
                </p>
              )}

              {/* Saved Entries */}
              {entries.length > 0 && (
                <div className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">
                  {entries.map((entry) => {
                    const isEditing = editingEntryId === entry.id;
                    if (isEditing) {
                      return (
                        <form
                          key={entry.id}
                          action={async (fd) => {
                            await updateConversation(fd);
                            onEditEntry(null);
                          }}
                          className="space-y-2.5 bg-[#FAF8FF] p-4"
                        >
                          <input
                            type="hidden"
                            name="activityId"
                            value={entry.id}
                          />
                          <input type="hidden" name="leadId" value={orgId} />
                          <div className="grid gap-2.5 sm:grid-cols-3">
                            <input
                              name="label"
                              required
                              defaultValue={entry.label ?? ""}
                              placeholder="Label (e.g. Follow-up 1)"
                              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs focus:border-[#4500A0] focus:outline-none"
                            />
                            <input
                              name="activityDate"
                              type="date"
                              defaultValue={toDateInputValue(
                                entry.activityDate,
                                entry.createdAt
                              )}
                              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs focus:border-[#4500A0] focus:outline-none"
                            />
                            <select
                              name="type"
                              defaultValue={entry.type}
                              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs focus:border-[#4500A0] focus:outline-none cursor-pointer"
                            >
                              {CONV_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>
                                  {t.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <textarea
                            name="summary"
                            required
                            rows={2}
                            defaultValue={entry.summary}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#4500A0] focus:outline-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => onEditEntry(null)}
                              className="rounded-lg border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#4500A0] px-3 py-1 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Save
                            </button>
                          </div>
                        </form>
                      );
                    }

                    return (
                      <div
                        key={entry.id}
                        className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-gray-900">
                              {entry.label || `${entry.type} note`}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                TYPE_BADGE[entry.type] ?? TYPE_BADGE.note
                              }`}
                            >
                              {entry.type}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 tabular-nums">
                              <Calendar className="h-3 w-3" />
                              {formatShortDate(
                                entry.activityDate,
                                entry.createdAt
                              )}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap text-sm text-gray-700">
                            {entry.summary}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry.id)}
                            title="Edit"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#4500A0] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => onDeleteEntry(entry.id)}
                            title="Delete"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add Entry Form or Single "+ Add entry" Button */}
              {isAdding ? (
                <form
                  action={async (fd) => {
                    await addConversation(fd);
                    onCancelAdd();
                  }}
                  className="space-y-2.5 rounded-xl border border-gray-200 bg-white p-4"
                >
                  <input type="hidden" name="leadId" value={orgId} />
                  <input
                    type="hidden"
                    name="contactName"
                    value={person.name}
                  />
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <input
                      name="label"
                      required
                      autoFocus
                      placeholder="Label (e.g. Follow-up 1)"
                      className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs focus:border-[#4500A0] focus:bg-white focus:outline-none"
                    />
                    <input
                      name="activityDate"
                      type="date"
                      defaultValue={todayInputValue()}
                      className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs focus:border-[#4500A0] focus:bg-white focus:outline-none"
                    />
                    <select
                      name="type"
                      defaultValue="call"
                      className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                    >
                      {CONV_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    name="summary"
                    required
                    rows={2}
                    placeholder="Summary of conversation..."
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={onCancelAdd}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#4500A0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={onStartAdd}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:border-[#4500A0] hover:text-[#4500A0] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add entry
                </button>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
