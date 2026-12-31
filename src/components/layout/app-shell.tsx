"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Building2,
  Users,
  CalendarClock,
  CalendarCheck2,
  NotebookPen,
  MessageSquareWarning,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronsUpDown,
  Check,
  Grid2x2,
} from "lucide-react";
import { NeshLogo } from "@/components/brand/nesh-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import type { SidebarCounts } from "@/lib/counts";
import type { WorkspaceSummary } from "@/features/workspaces/types";

interface AppShellProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  currentWorkspace: {
    id: number;
    name: string;
  };
  workspaces: WorkspaceSummary[];
  counts: SidebarCounts;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

function getPageTitle(pathname: string, base: string, wsName: string): string {
  if (pathname === base) return "Dashboard";
  if (pathname === `${base}/b2b`) return "B2B";
  if (pathname.startsWith(`${base}/b2b/`)) return "B2B Details";
  if (pathname === `${base}/b2c`) return "B2C";
  if (pathname.startsWith(`${base}/b2c/`)) return "B2C Details";
  if (pathname.startsWith(`${base}/daily-tracker`)) return "Daily Summary";
  if (pathname.startsWith(`${base}/meetings`)) return "Meetings";
  if (pathname.startsWith(`${base}/followups`)) return "Meetings";
  if (pathname.startsWith(`${base}/notes`)) return "Notes";
  if (pathname.startsWith(`${base}/feedback`)) return "Feedback & Issues";
  if (pathname.startsWith(`${base}/settings`)) return "Settings";
  return wsName;
}

export function AppShell({
  user,
  currentWorkspace,
  workspaces,
  counts,
  signOutAction,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const base = `/w/${currentWorkspace.id}`;
  const title = getPageTitle(pathname, base, currentWorkspace.name);
  const displayName = user.name || user.email || "User";
  const initial = displayName.charAt(0).toUpperCase();

  const navItems = [
    {
      href: base,
      label: "Dashboard",
      icon: LayoutDashboard,
      badge: null,
      exact: true,
    },
    { href: `${base}/b2b`, label: "B2B", icon: Building2, badge: counts.b2b },
    { href: `${base}/b2c`, label: "B2C", icon: Users, badge: counts.b2c },
    {
      href: `${base}/daily-tracker`,
      label: "Daily Summary",
      icon: CalendarCheck2,
      badge: null,
    },
    {
      href: `${base}/meetings`,
      label: "Meetings",
      icon: CalendarClock,
      badge: counts.meetings > 0 ? counts.meetings : null,
      accent: counts.meetings > 0,
    },
    {
      href: `${base}/notes`,
      label: "Notes",
      icon: NotebookPen,
      badge: counts.notes > 0 ? counts.notes : null,
    },
    {
      href: `${base}/feedback`,
      label: "Feedback",
      icon: MessageSquareWarning,
      badge: counts.feedback > 0 ? counts.feedback : null,
      accent: counts.feedback > 0,
    },
  ];

  const renderWorkspaceSwitcher = (onNavigate?: () => void) => (
    <div className="relative border-b border-gray-200 p-3">
      <button
        type="button"
        onClick={() => setSwitcherOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2 text-left transition hover:border-[#4500A0]/40 hover:bg-white cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-[#4500A0] to-[#7C3AED] text-[11px] font-bold text-white">
            {currentWorkspace.name.charAt(0).toUpperCase()}
          </span>
          <span className="truncate text-xs font-semibold text-gray-900">
            {currentWorkspace.name}
          </span>
        </div>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-gray-400" />
      </button>

      {switcherOpen && (
        <div className="absolute right-3 left-3 z-30 mt-1.5 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
          <div className="max-h-56 overflow-y-auto py-1">
            {workspaces.map((ws) => {
              const active = ws.id === currentWorkspace.id;
              return (
                <Link
                  key={ws.id}
                  href={`/w/${ws.id}`}
                  onClick={() => {
                    setSwitcherOpen(false);
                    onNavigate?.();
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition ${
                    active
                      ? "bg-[#F3ECFF] font-semibold text-[#4500A0]"
                      : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <span className="truncate">{ws.name}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                </Link>
              );
            })}
          </div>
          <div className="border-t border-gray-100 py-1">
            <Link
              href="/"
              onClick={() => {
                setSwitcherOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 hover:text-[#4500A0]"
            >
              <Grid2x2 className="h-3.5 w-3.5" />
              All organizations
            </Link>
          </div>
        </div>
      )}
    </div>
  );

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col justify-between p-3">
      <nav className="space-y-1">
        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch
              onClick={onNavigate}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-[#F3ECFF] text-[#4500A0]"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              {item.badge !== null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                    item.accent
                      ? "bg-amber-100 text-amber-800"
                      : isActive
                        ? "bg-white text-[#4500A0]"
                        : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-gray-200 pt-3">
        <Link
          href={`${base}/settings`}
          prefetch
          onClick={onNavigate}
          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
            pathname.startsWith(`${base}/settings`)
              ? "bg-[#F3ECFF] text-[#4500A0]"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          Settings
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FC]">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-gray-200 bg-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-14 items-center border-b border-gray-200 px-4">
          <Link href="/">
            <NeshLogo size={28} />
          </Link>
        </div>
        {renderWorkspaceSwitcher()}
        {renderNavLinks()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-gray-200 px-4">
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <NeshLogo size={28} />
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderWorkspaceSwitcher(() => setMobileOpen(false))}
            {renderNavLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-sm font-semibold tracking-tight text-gray-900 sm:text-base">
              {title}
            </h1>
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
                  {initial}
                </div>
              )}
              <span className="hidden text-sm font-medium text-gray-700 sm:inline">
                {displayName}
              </span>
            </div>

            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
