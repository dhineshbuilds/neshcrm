import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CalendarCheck2,
  NotebookPen,
  ShieldCheck,
  Users,
} from "lucide-react";
import { NeshLogo } from "@/components/brand/nesh-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const FEATURES = [
  {
    title: "B2B & B2C Pipelines",
    description:
      "Track organizations, individual contacts, outreach stages, and conversation history in isolated workspaces.",
    icon: Building2,
    badge: "bg-[#F3ECFF] text-[#4500A0]",
  },
  {
    title: "Google Calendar & Meet Sync",
    description:
      "Schedule demos directly from any lead record — NeshCRM creates the Google Calendar event and Google Meet link automatically.",
    icon: CalendarClock,
    badge: "bg-sky-50 text-sky-700",
  },
  {
    title: "Daily Work Summaries",
    description:
      "Log daily progress and next-day plans in a clean structured table searchable by month and keyword.",
    icon: CalendarCheck2,
    badge: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "Team Workspaces & Notes",
    description:
      "Invite teammates with role-based permissions (Owner, Admin, Editor, Viewer) and collaborate on rich workspace notes.",
    icon: NotebookPen,
    badge: "bg-amber-50 text-amber-700",
  },
];

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FC] text-[#111827]">
      {/* Public Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-8">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <NeshLogo size={30} />
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/privacy"
              className="hidden text-xs font-medium text-gray-600 hover:text-[#4500A0] sm:inline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hidden text-xs font-medium text-gray-600 hover:text-[#4500A0] sm:inline"
            >
              Terms
            </Link>
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#36007D]"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-700 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                NeshCRM &bull; Outreach &amp; Pipeline Workspace
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-5xl sm:leading-[1.12]">
                Turn scattered lead sheets into{" "}
                <span className="text-[#4500A0]">calm, clear deals.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-gray-600">
                <strong>NeshCRM</strong> is a lightweight multi-workspace CRM for
                managing B2B organizations, B2C leads, follow-up timelines,
                workspace notes, and Google Calendar / Google Meet demo
                scheduling in one place.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4500A0] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#36007D]"
                >
                  Continue with Google
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:border-[#4500A0]/40 hover:text-[#4500A0]"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>

            {/* Product Preview Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#4500A0]" />
                  <span className="text-xs font-semibold text-gray-900">
                    Workspace Pipeline Overview
                  </span>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Synced with Google Calendar
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                  <p className="text-[11px] font-medium text-gray-500">
                    B2B Orgs
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-gray-900">
                    185
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                  <p className="text-[11px] font-medium text-gray-500">
                    B2C Leads
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-gray-900">
                    48
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                  <p className="text-[11px] font-medium text-gray-500">
                    Demos Booked
                  </p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-gray-900">
                    14
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-gray-900">
                      Product Demo — Unico Finance
                    </p>
                    <p className="text-[11px] text-gray-500">
                      3:00 – 3:30 PM IST &bull; Auto-generated Google Meet
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                    Upcoming
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50/70 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-gray-900">
                      ANKR Consulting
                    </p>
                    <p className="text-[11px] text-gray-500">
                      B2B Pipeline &bull; Follow-up logged
                    </p>
                  </div>
                  <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-[#4500A0]">
                    Replied
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3"
                >
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${f.badge}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold text-gray-900">
                    {f.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-gray-600">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Google API Data Transparency Block */}
        <section className="mx-auto max-w-6xl px-4 pt-4 pb-16 sm:px-8">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-3xl space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4500A0]">
                  <ShieldCheck className="h-4 w-4" />
                  Google User Data &amp; Privacy Transparency
                </div>
                <h2 className="text-base font-semibold text-gray-900">
                  How NeshCRM uses Google Sign-In &amp; Google Calendar
                </h2>
                <p className="text-xs leading-relaxed text-gray-600">
                  NeshCRM uses Google OAuth to authenticate your account (name,
                  email address, and profile image) and optionally requests the{" "}
                  <code className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-800">
                    calendar.events
                  </code>{" "}
                  scope solely so you can create, update, or delete calendar
                  events and generate Google Meet links when scheduling meetings
                  inside NeshCRM. We never sell your data, never use Google user
                  data for advertising, and never train AI/ML models on Google
                  Workspace data.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Link
                  href="/privacy"
                  className="rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#4500A0]/40 hover:text-[#4500A0]"
                >
                  Read Privacy Policy
                </Link>
                <Link
                  href="/terms"
                  className="rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#4500A0]/40 hover:text-[#4500A0]"
                >
                  Terms of Service
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Public Footer with Mandatory Legal Links */}
      <footer className="border-t border-gray-200/80 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-gray-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <NeshLogo size={22} />
            <span>&copy; 2027 NeshCRM. All rights reserved.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <Link href="/privacy" className="hover:text-[#4500A0] hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#4500A0] hover:underline">
              Terms of Service
            </Link>
            <a
              href="mailto:dhineshbuilder@gmail.com"
              className="hover:text-[#4500A0] hover:underline"
            >
              Contact: dhineshbuilder@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
