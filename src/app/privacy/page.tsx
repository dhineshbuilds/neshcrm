import type { Metadata } from "next";
import Link from "next/link";
import { NeshLogo } from "@/components/brand/nesh-logo";

export const metadata: Metadata = {
  title: "Privacy Policy — NeshCRM",
  description:
    "Privacy Policy explaining how NeshCRM collects, uses, and protects your account and Google Calendar data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#111827] flex flex-col">
      <header className="border-b border-gray-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/login" className="hover:opacity-90 transition-opacity">
            <NeshLogo size={28} />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/terms"
              className="text-gray-600 hover:text-[#4500A0] transition-colors"
            >
              Terms
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-[#4500A0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3A0C8A] transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
        <article className="rounded-2xl border border-gray-200/80 bg-white p-8 sm:p-12 shadow-[0_12px_40px_-16px_rgba(69,0,160,0.08)] space-y-8">
          <div className="space-y-2 border-b border-gray-100 pb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4500A0]">
              Legal
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Privacy Policy
            </h1>
            <p className="text-sm text-gray-500">
              Effective date: January 1, 2027 &bull; NeshCRM (neshcrm.dhineshbuilds.com)
            </p>
          </div>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              1. Information We Collect
            </h2>
            <p>
              When you sign in to NeshCRM using Google OAuth, we receive your basic
              Google profile information: your <strong>name</strong>,{" "}
              <strong>email address</strong>, and <strong>profile picture</strong>.
              Within the workspace, we also store the CRM records you explicitly
              create, such as B2B/B2C leads, activity notes, meetings, feedback items,
              and daily logs.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              2. How We Use Google Calendar Data
            </h2>
            <p>
              NeshCRM requests access to the Google Calendar API scope (
              <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                https://www.googleapis.com/auth/calendar.events
              </code>
              ) solely to create and manage calendar events and Google Meet links for
              meetings you schedule inside NeshCRM.
            </p>
            <p>
              NeshCRM&apos;s use and transfer to any other app of information received
              from Google APIs adheres to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#4500A0] hover:underline"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We do not sell, rent, or use
              your Google user data for advertising or unrelated purposes.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              3. Data Storage &amp; Security
            </h2>
            <p>
              All workspace records and OAuth tokens are stored in encrypted managed
              PostgreSQL databases (Neon) and accessed over HTTPS. Workspaces are
              logically isolated so members can only access workspaces they own or
              have been explicitly invited to join.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              4. Team Invitations &amp; Email
            </h2>
            <p>
              If you invite a team member to your workspace, we use their email
              address solely to send the workspace invitation link with a hashed
              one-time token.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              5. Revoking Access &amp; Data Deletion
            </h2>
            <p>
              You can revoke NeshCRM&apos;s access to your Google account at any time
              from your{" "}
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#4500A0] hover:underline"
              >
                Google Account permissions page
              </a>
              . To request deletion of your account or workspace data, contact us at{" "}
              <a
                href="mailto:dhineshbuilder@gmail.com"
                className="font-medium text-[#4500A0] hover:underline"
              >
                dhineshbuilder@gmail.com
              </a>
              .
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">6. Contact</h2>
            <p>
              For any privacy questions or concerns regarding NeshCRM, please email{" "}
              <a
                href="mailto:dhineshbuilder@gmail.com"
                className="font-medium text-[#4500A0] hover:underline"
              >
                dhineshbuilder@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>

      <footer className="border-t border-gray-200/80 py-6 text-center text-xs text-gray-500">
        <span>&copy; 2027 NeshCRM &bull; </span>
        <Link href="/privacy" className="hover:text-[#4500A0] hover:underline">
          Privacy Policy
        </Link>
        <span> &bull; </span>
        <Link href="/terms" className="hover:text-[#4500A0] hover:underline">
          Terms of Service
        </Link>
      </footer>
    </div>
  );
}
