"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Plus,
  ArrowRight,
  Search,
  Building2,
  Users,
  X,
  LogOut,
  FolderKanban,
} from "lucide-react";
import { NeshLogo } from "@/components/brand/nesh-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  WORKSPACE_ROLE_LABELS,
  WORKSPACE_ROLE_STYLES,
} from "@/config/constants";
import { createWorkspace } from "@/features/workspaces/actions";
import type { WorkspaceSummary } from "@/features/workspaces/types";

interface WorkspacesHubProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  workspaces: WorkspaceSummary[];
  signOutAction: () => Promise<void>;
}

const CARD_ACCENTS = [
  "from-[#4500A0] to-[#7C3AED]",
  "from-indigo-600 to-blue-500",
  "from-emerald-600 to-teal-500",
  "from-amber-600 to-orange-500",
  "from-rose-600 to-pink-500",
];

export function WorkspacesHub({
  user,
  workspaces,
  signOutAction,
}: WorkspacesHubProps) {
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const displayName = user.name || user.email || "User";
  const userInitial = displayName.charAt(0).toUpperCase();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return workspaces;
    return workspaces.filter((w) => w.name.toLowerCase().includes(q));
  }, [workspaces, search]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FC]">
      {/* Clean Supabase / Neon-style Top Bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur-xs sm:px-8">
        <div className="flex items-center gap-3">
          <NeshLogo size={28} />
          <span className="hidden text-gray-300 sm:inline">/</span>
          <span className="hidden text-sm font-medium text-gray-600 sm:inline">
            Organizations
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeToggle />

          <div className="flex items-center gap-2">
            {user.image ? (
              <Image
                src={user.image}
                alt={displayName}
                width={28}
                height={28}
                className="h-7 w-7 rounded-full border border-gray-200 object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3ECFF] text-xs font-semibold text-[#4500A0]">
                {userInitial}
              </div>
            )}
            <span className="hidden text-sm font-medium text-gray-700 sm:inline">
              {displayName}
            </span>
          </div>

          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </form>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Your Organizations
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Create separate workspaces and manage each one independently.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#36007D] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New organization
          </button>
        </div>

        {/* Search */}
        {workspaces.length > 0 && (
          <div className="mt-6 max-w-sm">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search organizations..."
                className="w-full rounded-lg border border-gray-200 bg-white py-2 pr-3 pl-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Organization Cards Grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ws, idx) => {
            const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length];
            const wsInitial = ws.name.charAt(0).toUpperCase();
            return (
              <Link
                key={ws.id}
                href={`/w/${ws.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-[#4500A0]/40 hover:shadow-[0_8px_24px_-12px_rgba(69,0,160,0.18)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white shadow-xs ${accent}`}
                      >
                        {wsInitial}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-gray-900 group-hover:text-[#4500A0]">
                          {ws.name}
                        </h2>
                        <p className="text-[11px] text-gray-400">
                          Created{" "}
                          {new Date(ws.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-[#4500A0]" />
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-gray-100 pt-4 text-xs text-gray-600">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-gray-400" />
                        <strong className="font-semibold text-gray-900 tabular-nums">
                          {ws.b2bCount}
                        </strong>{" "}
                        B2B
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-gray-400" />
                        <strong className="font-semibold text-gray-900 tabular-nums">
                          {ws.b2cCount}
                        </strong>{" "}
                        B2C
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                        WORKSPACE_ROLE_STYLES[ws.role] ??
                        WORKSPACE_ROLE_STYLES.viewer
                      }`}
                    >
                      {WORKSPACE_ROLE_LABELS[ws.role] ?? ws.role}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}

          {/* New Organization Dashed Card */}
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="flex min-h-[144px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white/60 p-5 text-center transition hover:border-[#4500A0]/50 hover:bg-[#FAF8FF] cursor-pointer"
          >
            <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3ECFF] text-[#4500A0]">
              <Plus className="h-5 w-5" />
            </span>
            <span className="text-sm font-semibold text-gray-900">
              New organization
            </span>
            <span className="mt-0.5 text-xs text-gray-500">
              Create a fresh workspace
            </span>
          </button>
        </div>

        {workspaces.length > 0 && filtered.length === 0 && (
          <div className="mt-8 text-center text-sm text-gray-500">
            No organizations match &ldquo;{search}&rdquo;.
          </div>
        )}
      </main>

      {/* Create Organization Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setShowCreate(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3ECFF] text-[#4500A0]">
                  <FolderKanban className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">
                    Create new organization
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Starts with its own empty B2B, B2C, and follow-ups.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form action={createWorkspace} className="space-y-4">
              <div>
                <label
                  htmlFor="ws-name"
                  className="mb-1 block text-xs font-medium text-gray-700"
                >
                  Organization name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="ws-name"
                  name="name"
                  required
                  autoFocus
                  placeholder="e.g. MyGyan Outreach, Client A, College Leads"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <SubmitButton pendingText="Creating...">
                  Create organization
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
