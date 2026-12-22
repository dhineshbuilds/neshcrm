"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Check,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from "lucide-react";
import {
  B2C_CATEGORY_STYLES,
  B2C_STATUSES,
  CONVERSATION_TYPES,
  CONVERSATION_TYPE_LABELS,
  CONVERSATION_TYPE_STYLES,
} from "@/config/constants";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  formatShortDate,
  toDateInputValue,
  todayInputValue,
} from "@/lib/format";
import {
  addB2CConversation,
  updateB2CConversation,
  deleteB2CConversation,
  updateB2CStatus,
} from "@/features/b2c/actions";
import type { B2CConversationItem, B2CRow } from "@/features/b2c/types";

export function B2CContactDetail({
  workspaceId,
  contact,
  conversations,
}: {
  workspaceId: number;
  contact: B2CRow;
  conversations: B2CConversationItem[];
}) {
  const [status, setStatus] = useState(contact.outreachStatus);
  const [isAdding, setIsAdding] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Clean Flat Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href={`/w/${workspaceId}/b2c`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition hover:text-[#4500A0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to B2C
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-gray-900">
              {contact.fullName}
            </h2>
            {contact.program && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  B2C_CATEGORY_STYLES[contact.program] ??
                  B2C_CATEGORY_STYLES.Other
                }`}
              >
                {contact.program}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
            {contact.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 text-gray-400" />
                {contact.phone}
              </span>
            )}
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="inline-flex items-center gap-1 hover:text-[#4500A0]"
              >
                <Mail className="h-3 w-3 text-gray-400" />
                {contact.email}
              </a>
            )}
            {contact.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-gray-400" />
                {contact.location}
              </span>
            )}
            {contact.linkedinUrl && (
              <a
                href={
                  /^https?:\/\//i.test(contact.linkedinUrl.trim())
                    ? contact.linkedinUrl.trim()
                    : `https://${contact.linkedinUrl.trim()}`
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#0A66C2] hover:underline"
              >
                LinkedIn
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {(contact.organization || contact.program) && (
              <span>
                {[contact.organization, contact.program]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Outreach status"
            value={status}
            disabled={isPending}
            onChange={(e) => {
              const next = e.target.value;
              setStatus(next);
              startTransition(async () => {
                await updateB2CStatus(workspaceId, contact.id, next);
              });
            }}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:border-[#4500A0] focus:outline-none cursor-pointer disabled:opacity-60"
          >
            {B2C_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setEditingEntryId(null);
              setIsAdding(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add entry
          </button>
        </div>
      </div>

      {contact.notes && (
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-600">
          <span className="font-semibold text-gray-800">Notes:</span>{" "}
          {contact.notes}
        </div>
      )}

      {/* Add Entry Form */}
      {isAdding && (
        <form
          action={async (fd) => {
            await addB2CConversation(fd);
            setIsAdding(false);
          }}
          className="space-y-2.5 rounded-2xl border border-[#4500A0]/25 bg-[#FAF8FF] p-5"
        >
          <input type="hidden" name="workspaceId" value={workspaceId} />
          <input type="hidden" name="contactId" value={contact.id} />
          <div className="grid gap-2.5 sm:grid-cols-3">
            <input
              name="label"
              required
              autoFocus
              placeholder="Label (e.g. Follow-up 1)"
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs focus:border-[#4500A0] focus:outline-none"
            />
            <input
              name="activityDate"
              type="date"
              defaultValue={todayInputValue()}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs focus:border-[#4500A0] focus:outline-none"
            />
            <select
              name="type"
              defaultValue="call"
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs focus:border-[#4500A0] focus:outline-none cursor-pointer"
            >
              {CONVERSATION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            name="summary"
            required
            rows={6}
            placeholder="Summary of conversation..."
            className="w-full min-h-[140px] resize-y rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#4500A0] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <SubmitButton
              pendingText="Saving..."
              className="rounded-lg bg-[#4500A0] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
            >
              Save
            </SubmitButton>
          </div>
        </form>
      )}

      {/* Follow-ups Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 bg-gray-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Follow-ups & Conversations ({conversations.length})
        </div>

        {conversations.length === 0 ? (
          <div className="px-5 py-14 text-center text-sm text-gray-500">
            No entries yet. Click <strong>+ Add entry</strong> to log a
            conversation or follow-up.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {conversations.map((entry) => {
              if (editingEntryId === entry.id) {
                return (
                  <form
                    key={entry.id}
                    action={async (fd) => {
                      await updateB2CConversation(fd);
                      setEditingEntryId(null);
                    }}
                    className="space-y-2.5 bg-[#FAF8FF] p-5"
                  >
                    <input
                      type="hidden"
                      name="workspaceId"
                      value={workspaceId}
                    />
                    <input type="hidden" name="activityId" value={entry.id} />
                    <input type="hidden" name="contactId" value={contact.id} />
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        name="label"
                        required
                        defaultValue={entry.label ?? ""}
                        placeholder="Label"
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
                        {CONVERSATION_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      name="summary"
                      required
                      rows={6}
                      defaultValue={entry.summary}
                      className="w-full min-h-[140px] resize-y rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#4500A0] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingEntryId(null)}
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
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-gray-900">
                        {entry.label ||
                          `${CONVERSATION_TYPE_LABELS[entry.type] ?? entry.type} note`}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          CONVERSATION_TYPE_STYLES[entry.type] ??
                          CONVERSATION_TYPE_STYLES.note
                        }`}
                      >
                        {CONVERSATION_TYPE_LABELS[entry.type] ?? entry.type}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 tabular-nums">
                        <Calendar className="h-3 w-3" />
                        {formatShortDate(entry.activityDate, entry.createdAt)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-gray-700">
                      {entry.summary}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingEntryId(entry.id)}
                      title="Edit"
                      className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-[#4500A0] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await deleteB2CConversation(
                            workspaceId,
                            entry.id,
                            contact.id
                          );
                        })
                      }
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
      </div>
    </div>
  );
}
