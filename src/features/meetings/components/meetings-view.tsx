"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Plus,
  Calendar as CalendarIcon,
  Table2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Video,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  Copy,
  Check,
} from "lucide-react";
import {
  CONVERSATION_TYPE_LABELS,
  CONVERSATION_TYPE_STYLES,
  MEETING_STATUSES,
  MEETING_STATUS_LABELS,
  MEETING_STATUS_STYLES,
  MEETING_TYPES,
} from "@/config/constants";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  createMeeting,
  updateMeeting,
  updateMeetingStatus,
  deleteMeeting,
} from "@/features/meetings/actions";
import type {
  MeetingItem,
  MeetingTargetOption,
} from "@/features/meetings/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toLocalDateStr(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toLocalTimeStr(iso: string): string {
  const d = new Date(iso);
  const h = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${min}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function normalizeMeetingUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (
    !trimmed.includes(" ") &&
    /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(trimmed)
  ) {
    return `https://${trimmed}`;
  }
  return null;
}

export function MeetingsView({
  workspaceId,
  items,
  targets,
  calendarConnected,
}: {
  workspaceId: number;
  items: MeetingItem[];
  targets: MeetingTargetOption[];
  calendarConnected: boolean;
}) {
  const [view, setView] = useState<"table" | "calendar">("table");
  const [statusTab, setStatusTab] = useState<
    "all" | "upcoming" | "completed" | "cancelled"
  >("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [localStatus, setLocalStatus] = useState<Record<number, string>>({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<MeetingItem | null>(null);
  const [prefillDate, setPrefillDate] = useState<string>("");
  const [modalTitle, setModalTitle] = useState("");
  const [modalType, setModalType] = useState<"online_meeting" | "onsite_meeting">("online_meeting");
  const [modalDate, setModalDate] = useState("");
  const [modalTime, setModalTime] = useState("10:00");
  const [modalDuration, setModalDuration] = useState(30);
  const [modalTarget, setModalTarget] = useState("");
  const [modalContact, setModalContact] = useState("");
  const [modalAttendeeEmail, setModalAttendeeEmail] = useState("");
  const [modalLocation, setModalLocation] = useState("");
  const [modalShowCustomLink, setModalShowCustomLink] = useState(false);
  const [modalSyncCalendar, setModalSyncCalendar] = useState(true);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingItem | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [isPending, startTransition] = useTransition();

  const handleCopyLink = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const getStatus = (item: MeetingItem) =>
    item.source === "meeting" ? (localStatus[item.dbId] ?? item.status) : item.status;

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const status =
        item.source === "meeting"
          ? (localStatus[item.dbId] ?? item.status)
          : item.status;
      if (statusTab !== "all") {
        if (statusTab === "upcoming") {
          if (status !== "upcoming" && status !== "rescheduled") return false;
        } else if (status !== statusTab) {
          return false;
        }
      }
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      return true;
    });
  }, [items, statusTab, typeFilter, localStatus]);

  const counts = useMemo(() => {
    let upcoming = 0;
    let completed = 0;
    let cancelled = 0;
    for (const item of items) {
      const s =
        item.source === "meeting"
          ? (localStatus[item.dbId] ?? item.status)
          : item.status;
      if (s === "upcoming" || s === "rescheduled") upcoming++;
      else if (s === "completed") completed++;
      else if (s === "cancelled") cancelled++;
    }
    return { all: items.length, upcoming, completed, cancelled };
  }, [items, localStatus]);

  // Calendar grid generation
  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; day: number; inMonth: boolean }> = [];

    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dt = new Date(year, month - 1, d);
      cells.push({
        dateStr: toLocalDateStr(dt.toISOString()),
        day: d,
        inMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({
        dateStr: toLocalDateStr(dt.toISOString()),
        day: d,
        inMonth: true,
      });
    }

    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - firstDay - daysInMonth + 1;
      const dt = new Date(year, month + 1, nextDay);
      cells.push({
        dateStr: toLocalDateStr(dt.toISOString()),
        day: nextDay,
        inMonth: false,
      });
    }

    return cells;
  }, [monthCursor]);

  const meetingsByDate = useMemo(() => {
    const map = new Map<string, MeetingItem[]>();
    for (const item of filtered) {
      const key = toLocalDateStr(item.scheduledAt);
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
      );
    }
    return map;
  }, [filtered]);

  const todayStr = toLocalDateStr(new Date().toISOString());

  const getNextHalfHourStr = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() < 30 ? 30 : 60, 0, 0);
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  };

  const formatTimePreview = (dateStr: string, timeStr: string, mins: number) => {
    if (!dateStr || !timeStr) return "";
    const start = new Date(`${dateStr}T${timeStr}:00+05:30`);
    if (Number.isNaN(start.getTime())) return "";
    const end = new Date(start.getTime() + mins * 60 * 1000);
    const day = start.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    });
    const t1 = start.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
    const t2 = end.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
    return `${day} · ${t1} – ${t2} IST`;
  };

  const handleTargetChange = (value: string) => {
    setModalTarget(value);
    const found = targets.find((t) => t.value === value);
    if (!found) return;
    if (found.contactName) setModalContact(found.contactName);
    if (found.email) setModalAttendeeEmail(found.email);
    if (!modalTitle.trim()) {
      setModalTitle(`MyGyan AI Demo — ${found.name}`);
    }
  };

  const openScheduleModal = (dateStr = "") => {
    const d = dateStr || todayStr;
    setEditing(null);
    setPrefillDate(d);
    setModalTitle("");
    setModalType("online_meeting");
    setModalDate(d);
    setModalTime(getNextHalfHourStr());
    setModalDuration(30);
    setModalTarget("");
    setModalContact("");
    setModalAttendeeEmail("");
    setModalLocation("");
    setModalShowCustomLink(false);
    setModalSyncCalendar(calendarConnected);
    setShowModal(true);
  };

  const openEditModal = (item: MeetingItem) => {
    if (item.source !== "meeting") return;
    const d = toLocalDateStr(item.scheduledAt);
    setSelectedMeeting(null);
    setEditing(item);
    setPrefillDate(d);
    setModalTitle(item.title);
    setModalType(item.type);
    setModalDate(d);
    setModalTime(toLocalTimeStr(item.scheduledAt));
    setModalDuration(30);
    setModalTarget(
      item.entityType && item.entityId
        ? `${item.entityType}:${item.entityId}`
        : ""
    );
    setModalContact(item.contactName ?? "");
    setModalAttendeeEmail(item.attendeeEmail ?? "");
    setModalLocation(item.locationOrLink ?? "");
    setModalShowCustomLink(Boolean(item.locationOrLink));
    setModalSyncCalendar(Boolean(item.googleEventId));
    setShowModal(true);
  };

  const monthLabel = monthCursor.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        {/* Status Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-gray-100 p-1">
          {(
            [
              { id: "all", label: `All (${counts.all})` },
              { id: "upcoming", label: `Upcoming (${counts.upcoming})` },
              { id: "completed", label: `Completed (${counts.completed})` },
              { id: "cancelled", label: `Cancelled (${counts.cancelled})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                statusTab === tab.id
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by meeting type"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:border-[#4500A0] focus:outline-none cursor-pointer"
          >
            <option value="all">All types</option>
            {MEETING_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          {/* Table | Calendar Toggle */}
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => setView("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                view === "table"
                  ? "bg-white text-[#4500A0] shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setView("calendar")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                view === "calendar"
                  ? "bg-white text-[#4500A0] shadow-xs"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={() => openScheduleModal()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Schedule meeting
          </button>
        </div>
      </div>

      {/* ── TABLE VIEW ─────────────────────────────────────────────────────── */}
      {view === "table" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr className="divide-x divide-gray-200">
                  <th className="w-14 px-3 py-3 text-center">S.No</th>
                  <th className="px-4 py-3">Meeting</th>
                  <th className="px-4 py-3">With</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="w-24 px-3 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item, idx) => {
                  const status = getStatus(item);
                  const entityHref =
                    item.entityType && item.entityId
                      ? `/w/${workspaceId}/${item.entityType}/${item.entityId}`
                      : null;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedMeeting(item)}
                      className="divide-x divide-gray-100 transition hover:bg-[#FAF8FF] cursor-pointer"
                    >
                      <td className="px-3 py-3 text-center text-xs font-medium text-gray-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-gray-900">
                            {item.title}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              CONVERSATION_TYPE_STYLES[item.type] ??
                              CONVERSATION_TYPE_STYLES.note
                            }`}
                          >
                            {CONVERSATION_TYPE_LABELS[item.type] ?? item.type}
                          </span>
                        </div>
                        {item.locationOrLink && (() => {
                          const href = normalizeMeetingUrl(item.locationOrLink);
                          return (
                            <div
                              className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {href ? (
                                <>
                                  <a
                                    href={href}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[#4500A0] hover:underline"
                                  >
                                    <Video className="h-3 w-3" />
                                    Join link
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyLink(item.id, href)}
                                    title="Copy meeting link"
                                    className="inline-flex items-center gap-1 rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-600 transition hover:border-[#4500A0]/40 hover:text-[#4500A0] cursor-pointer"
                                  >
                                    {copiedId === item.id ? (
                                      <>
                                        <Check className="h-2.5 w-2.5 text-emerald-600" />
                                        Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-2.5 w-2.5" />
                                        Copy
                                      </>
                                    )}
                                  </button>
                                </>
                              ) : (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3 w-3 text-gray-400" />
                                  {item.locationOrLink}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td
                        className="px-4 py-3 text-xs text-gray-600"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {entityHref ? (
                          <Link
                            href={entityHref}
                            className="font-medium text-gray-900 hover:text-[#4500A0]"
                          >
                            {item.entityName ?? "View record"}
                          </Link>
                        ) : (
                          <span>{item.entityName ?? "—"}</span>
                        )}
                        {item.contactName && (
                          <div className="text-gray-400">
                            {item.contactName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-xs font-medium text-gray-900 tabular-nums">
                          {formatDate(item.scheduledAt)}
                        </div>
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-gray-500 tabular-nums">
                          <Clock className="h-3 w-3 text-gray-400" />
                          {item.source === "meeting"
                            ? formatTime(item.scheduledAt)
                            : "Logged"}
                        </div>
                      </td>
                      <td
                        className="px-4 py-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.source === "meeting" ? (
                          <select
                            value={status}
                            disabled={isPending}
                            onChange={(e) => {
                              const next = e.target.value;
                              setLocalStatus((prev) => ({
                                ...prev,
                                [item.dbId]: next,
                              }));
                              startTransition(async () => {
                                await updateMeetingStatus(
                                  workspaceId,
                                  item.dbId,
                                  next
                                );
                              });
                            }}
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer focus:outline-none disabled:opacity-60 ${
                              MEETING_STATUS_STYLES[status] ??
                              MEETING_STATUS_STYLES.upcoming
                            }`}
                          >
                            {MEETING_STATUSES.map((s) => (
                              <option
                                key={s}
                                value={s}
                                className="bg-white text-gray-900"
                              >
                                {MEETING_STATUS_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            Completed
                          </span>
                        )}
                      </td>
                      <td
                        className="px-3 py-3 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.source === "meeting" ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title="Edit meeting"
                              className="rounded-md p-1.5 text-gray-400 hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  await deleteMeeting(workspaceId, item.dbId);
                                })
                              }
                              title="Delete meeting"
                              className="rounded-md p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : entityHref ? (
                          <Link
                            href={entityHref}
                            className="text-xs font-medium text-[#4500A0] hover:underline"
                          >
                            Open
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-14 text-center text-sm text-gray-500"
                    >
                      No meetings found. Click{" "}
                      <strong>+ Schedule meeting</strong> to add one with a date
                      and time.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CALENDAR VIEW ──────────────────────────────────────────────────── */}
      {view === "calendar" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-gray-900">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setMonthCursor(
                    new Date(now.getFullYear(), now.getMonth(), 1)
                  );
                }}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() =>
                  setMonthCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1)
                  )
                }
                className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() =>
                  setMonthCursor(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1)
                  )
                }
                className="rounded-lg border border-gray-200 p-1.5 text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="border-r border-gray-200 py-2.5 last:border-r-0"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-gray-200">
            {calendarDays.map((cell) => {
              const dayMeetings = meetingsByDate.get(cell.dateStr) ?? [];
              const isToday = cell.dateStr === todayStr;

              return (
                <div
                  key={cell.dateStr}
                  onClick={() => openScheduleModal(cell.dateStr)}
                  className={`min-h-[112px] p-2 transition hover:bg-[#FAF8FF] cursor-pointer ${
                    cell.inMonth ? "bg-white" : "bg-gray-50/60"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isToday
                          ? "bg-[#4500A0] text-white"
                          : cell.inMonth
                            ? "text-gray-800"
                            : "text-gray-400"
                      }`}
                    >
                      {cell.day}
                    </span>
                  </div>

                  <div className="space-y-1">
                    {dayMeetings.map((m) => {
                      const isOnsite = m.type === "onsite_meeting";
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMeeting(m);
                          }}
                          className={`block w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-medium transition cursor-pointer ${
                            isOnsite
                              ? "bg-amber-50 text-amber-800 hover:bg-amber-100"
                              : "bg-sky-50 text-sky-800 hover:bg-sky-100"
                          }`}
                        >
                          {m.source === "meeting" && (
                            <span className="mr-1 font-semibold tabular-nums">
                              {formatTime(m.scheduledAt)}
                            </span>
                          )}
                          {m.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SCHEDULE / EDIT MEETING MODAL ──────────────────────────────────── */}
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
          <div className="relative z-10 w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  {editing ? "Edit meeting" : "Schedule meeting"}
                </h3>
                {formatTimePreview(modalDate, modalTime, modalDuration) && (
                  <p className="mt-0.5 text-xs text-gray-500">
                    {formatTimePreview(modalDate, modalTime, modalDuration)}
                  </p>
                )}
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
                  await updateMeeting(fd);
                } else {
                  await createMeeting(fd);
                }
                setShowModal(false);
                setEditing(null);
              }}
              className="space-y-5 p-6"
            >
              <input type="hidden" name="workspaceId" value={workspaceId} />
              <input type="hidden" name="type" value={modalType} />
              <input type="hidden" name="durationMinutes" value={modalDuration} />
              {editing && (
                <input type="hidden" name="id" value={editing.dbId} />
              )}

              {/* Section 1: Details */}
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  Details
                </p>

                <input
                  name="title"
                  required
                  autoFocus
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  placeholder="Meeting title (e.g. MyGyan AI Demo — Unico)"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />

                {/* Segmented Online / In-person Toggle */}
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-gray-100 p-1">
                  <button
                    type="button"
                    onClick={() => setModalType("online_meeting")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      modalType === "online_meeting"
                        ? "bg-white text-[#4500A0] shadow-xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Video className="h-3.5 w-3.5" />
                    Google Meet
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalType("onsite_meeting")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                      modalType === "onsite_meeting"
                        ? "bg-white text-[#4500A0] shadow-xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    In-person
                  </button>
                </div>

                {/* Date, Start Time, Duration */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Date
                    </label>
                    <input
                      name="date"
                      type="date"
                      required
                      value={modalDate || prefillDate || todayStr}
                      onChange={(e) => setModalDate(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Start time (IST)
                    </label>
                    <input
                      name="time"
                      type="time"
                      required
                      value={modalTime}
                      onChange={(e) => setModalTime(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-medium text-gray-500">
                    Duration:
                  </span>
                  {[15, 30, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setModalDuration(mins)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                        modalDuration === mins
                          ? "border-[#4500A0] bg-[#F3ECFF] text-[#4500A0]"
                          : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {mins} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 2: People (auto-fills from B2B/B2C) */}
              <div className="space-y-3 border-t border-gray-100 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  People
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Link B2B / B2C lead
                    </label>
                    <select
                      name="target"
                      value={modalTarget}
                      onChange={(e) => handleTargetChange(e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                    >
                      <option value="">General (not linked)</option>
                      {targets.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Contact person
                    </label>
                    <input
                      name="contactName"
                      value={modalContact}
                      onChange={(e) => setModalContact(e.target.value)}
                      placeholder="Auto-filled from lead"
                      className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">
                    Attendee email(s) for invite
                  </label>
                  <input
                    name="attendeeEmail"
                    value={modalAttendeeEmail}
                    onChange={(e) => setModalAttendeeEmail(e.target.value)}
                    placeholder="name@company.com, cc@company.com"
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">
                    Separate multiple emails with commas to send invites to everyone.
                  </p>
                </div>
              </div>

              {/* Section 3: Location / Google Calendar & Notes */}
              <div className="space-y-3 border-t border-gray-100 pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    {modalType === "online_meeting" ? "Google Meet & Calendar" : "Location & Status"}
                  </p>
                  <select
                    name="status"
                    defaultValue={editing?.status ?? "upcoming"}
                    className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:border-[#4500A0] focus:outline-none cursor-pointer"
                  >
                    {MEETING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {MEETING_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                {calendarConnected ? (
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 cursor-pointer">
                    <span className="flex items-center gap-2 font-medium">
                      <input
                        type="checkbox"
                        name="syncCalendar"
                        checked={modalSyncCalendar}
                        onChange={(e) => setModalSyncCalendar(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#4500A0]"
                      />
                      {editing?.googleEventId
                        ? "Synced with Google Calendar (updates sent)"
                        : modalType === "online_meeting"
                          ? "Auto-create Google Calendar event & Meet link"
                          : "Add event to Google Calendar"}
                    </span>
                  </label>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-[11px] text-amber-800">
                    Google Calendar isn&apos;t connected yet. Sign out and sign in with Google once to enable auto Meet links.
                  </div>
                )}

                {modalType === "online_meeting" &&
                calendarConnected &&
                modalSyncCalendar &&
                !modalShowCustomLink ? (
                  <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500">
                    <span>Google Meet link will be generated automatically on save.</span>
                    <button
                      type="button"
                      onClick={() => setModalShowCustomLink(true)}
                      className="shrink-0 font-medium text-[#4500A0] hover:underline cursor-pointer"
                    >
                      Paste custom link
                    </button>
                    <input type="hidden" name="locationOrLink" value={modalLocation} />
                  </div>
                ) : (
                  <input
                    name="locationOrLink"
                    value={modalLocation}
                    onChange={(e) => setModalLocation(e.target.value)}
                    placeholder={
                      modalType === "online_meeting"
                        ? "https://meet.google.com/..."
                        : "Campus address / room name"
                    }
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">
                    Agenda / Notes
                  </label>
                  <textarea
                    name="notes"
                    rows={3}
                    defaultValue={editing?.notes ?? ""}
                    placeholder="Key points to cover or prep notes (also added to the Calendar invite)..."
                    className="w-full resize-y rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-relaxed focus:border-[#4500A0] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4">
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
                <SubmitButton
                  pendingText={editing ? "Saving..." : "Scheduling..."}
                >
                  {editing ? "Save changes" : "Schedule meeting"}
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MEETING DETAIL POPUP ───────────────────────────────────────────── */}
      {selectedMeeting && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setSelectedMeeting(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      CONVERSATION_TYPE_STYLES[selectedMeeting.type] ??
                      CONVERSATION_TYPE_STYLES.note
                    }`}
                  >
                    {CONVERSATION_TYPE_LABELS[selectedMeeting.type] ??
                      selectedMeeting.type}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {selectedMeeting.source === "activity"
                      ? "Logged from record"
                      : MEETING_STATUS_LABELS[selectedMeeting.status] ??
                        selectedMeeting.status}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-gray-900">
                  {selectedMeeting.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedMeeting(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-3.5 w-3.5 text-gray-400" />
                <span>
                  {formatDate(selectedMeeting.scheduledAt)}
                  {selectedMeeting.source === "meeting" &&
                    ` · ${formatTime(selectedMeeting.scheduledAt)}`}
                </span>
              </div>
              {(selectedMeeting.entityName || selectedMeeting.contactName) && (
                <div>
                  <strong className="text-gray-700">With:</strong>{" "}
                  {selectedMeeting.entityName}
                  {selectedMeeting.contactName
                    ? ` · ${selectedMeeting.contactName}`
                    : ""}
                </div>
              )}
              {selectedMeeting.locationOrLink && (() => {
                const href = normalizeMeetingUrl(selectedMeeting.locationOrLink);
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    {href ? (
                      <>
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#4500A0] hover:underline"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Join meeting
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyLink(`popup-${selectedMeeting.id}`, href)
                          }
                          className="inline-flex items-center gap-1 rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-medium text-gray-600 transition hover:border-[#4500A0]/40 hover:text-[#4500A0] cursor-pointer"
                        >
                          {copiedId === `popup-${selectedMeeting.id}` ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy link
                            </>
                          )}
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gray-400" />
                        {selectedMeeting.locationOrLink}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            {selectedMeeting.notes && (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                {selectedMeeting.notes}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              {selectedMeeting.entityType && selectedMeeting.entityId && (
                <Link
                  href={`/w/${workspaceId}/${selectedMeeting.entityType}/${selectedMeeting.entityId}`}
                  onClick={() => setSelectedMeeting(null)}
                  className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Open record
                </Link>
              )}
              {selectedMeeting.source === "meeting" && (
                <button
                  type="button"
                  onClick={() => openEditModal(selectedMeeting)}
                  className="rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#36007D] cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
