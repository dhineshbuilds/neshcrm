"use client";

import { RotateCcw } from "lucide-react";

const STATUS_DOT_COLORS: Record<string, string> = {
  "Not contacted": "bg-gray-400",
  Contacted: "bg-indigo-500",
  Replied: "bg-[#7C3AED]",
  Interested: "bg-sky-500",
  "Demo scheduled": "bg-blue-500",
  "Demo completed": "bg-teal-500",
  "Trial started": "bg-amber-500",
  Converted: "bg-emerald-500",
  Rejected: "bg-rose-500",
  Bounced: "bg-rose-400",
};

const STATUS_ACTIVE_STYLES: Record<
  string,
  { pill: string; dot: string; badge: string }
> = {
  All: {
    pill: "border-[#4500A0] bg-[#4500A0] text-white shadow-xs",
    dot: "bg-white",
    badge: "bg-white/20 text-white",
  },
  "Not contacted": {
    pill: "border-gray-700 bg-gray-800 text-white shadow-xs",
    dot: "bg-gray-300",
    badge: "bg-white/20 text-white",
  },
  Contacted: {
    pill: "border-indigo-600 bg-indigo-600 text-white shadow-xs",
    dot: "bg-indigo-200",
    badge: "bg-white/20 text-white",
  },
  Replied: {
    pill: "border-[#4500A0] bg-[#4500A0] text-white shadow-xs",
    dot: "bg-purple-200",
    badge: "bg-white/20 text-white",
  },
  Interested: {
    pill: "border-sky-600 bg-sky-600 text-white shadow-xs",
    dot: "bg-sky-200",
    badge: "bg-white/20 text-white",
  },
  "Demo scheduled": {
    pill: "border-blue-600 bg-blue-600 text-white shadow-xs",
    dot: "bg-blue-200",
    badge: "bg-white/20 text-white",
  },
  "Demo completed": {
    pill: "border-teal-600 bg-teal-600 text-white shadow-xs",
    dot: "bg-teal-200",
    badge: "bg-white/20 text-white",
  },
  "Trial started": {
    pill: "border-amber-600 bg-amber-600 text-white shadow-xs",
    dot: "bg-amber-200",
    badge: "bg-white/20 text-white",
  },
  Converted: {
    pill: "border-emerald-600 bg-emerald-600 text-white shadow-xs",
    dot: "bg-emerald-200",
    badge: "bg-white/20 text-white",
  },
  Rejected: {
    pill: "border-rose-600 bg-rose-600 text-white shadow-xs",
    dot: "bg-rose-200",
    badge: "bg-white/20 text-white",
  },
  Bounced: {
    pill: "border-rose-600 bg-rose-600 text-white shadow-xs",
    dot: "bg-rose-200",
    badge: "bg-white/20 text-white",
  },
};

interface StatusFilterBarProps {
  statuses: readonly string[];
  selected: string;
  onSelect: (status: string) => void;
  counts: Record<string, number>;
  totalCount: number;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
}

export function StatusFilterBar({
  statuses,
  selected,
  onSelect,
  counts,
  totalCount,
  hasActiveFilters = false,
  onResetFilters,
}: StatusFilterBarProps) {
  const allItems = ["All", ...statuses];

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200/80 bg-[#F8F9FC] px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {allItems.map((status) => {
          const active = selected === status;
          const count = status === "All" ? totalCount : (counts[status] ?? 0);
          const isEmpty = status !== "All" && count === 0;
          const activeTheme =
            STATUS_ACTIVE_STYLES[status] ?? STATUS_ACTIVE_STYLES.All;
          const dotColor = STATUS_DOT_COLORS[status] ?? "bg-gray-400";

          return (
            <button
              key={status}
              type="button"
              onClick={() =>
                onSelect(active && status !== "All" ? "All" : status)
              }
              className={`group inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? activeTheme.pill
                  : isEmpty
                    ? "border-transparent bg-transparent text-gray-400 hover:border-gray-200 hover:bg-white/80 hover:text-gray-600"
                    : "border-gray-200/90 bg-white text-gray-700 shadow-2xs hover:border-[#4500A0]/35 hover:text-gray-900"
              }`}
            >
              {status !== "All" && (
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-opacity ${
                    active
                      ? activeTheme.dot
                      : isEmpty
                        ? `${dotColor} opacity-35 group-hover:opacity-70`
                        : dotColor
                  }`}
                />
              )}
              <span>{status}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                  active
                    ? activeTheme.badge
                    : isEmpty
                      ? "text-gray-400 group-hover:bg-gray-100 group-hover:text-gray-600"
                      : "bg-gray-100 text-gray-600 group-hover:bg-[#F3ECFF] group-hover:text-[#4500A0]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {hasActiveFilters && onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-gray-500 transition hover:bg-gray-200/60 hover:text-gray-800 cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      )}
    </div>
  );
}
