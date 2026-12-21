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
  Settings,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { NeshLogo } from "@/components/nesh-logo";
import type { SidebarCounts } from "@/lib/counts";

interface AppShellProps {
  title: string;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  counts: SidebarCounts;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

export function AppShell({
  title,
  user,
  counts,
  signOutAction,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = user.name || user.email || "User";
  const initial = displayName.charAt(0).toUpperCase();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard, badge: null },
    { href: "/b2b", label: "B2B", icon: Building2, badge: counts.b2b },
    { href: "/b2c", label: "B2C", icon: Users, badge: counts.b2c },
    {
      href: "/followups",
      label: "Follow-ups",
      icon: CalendarClock,
      badge: counts.followups > 0 ? counts.followups : null,
      accent: counts.followups > 0,
    },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col justify-between p-3">
      <nav className="space-y-1">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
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
          href="/settings"
          onClick={onNavigate}
          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
            pathname.startsWith("/settings")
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
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-gray-200 bg-white lg:flex">
        <div className="flex h-14 items-center border-b border-gray-200 px-4">
          <Link href="/">
            <NeshLogo size={28} />
          </Link>
        </div>
        {renderNavLinks()}
      </aside>

      {/* Mobile Sidebar Overlay */}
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
            {renderNavLinks(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-semibold tracking-tight text-gray-900 sm:text-base">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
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
