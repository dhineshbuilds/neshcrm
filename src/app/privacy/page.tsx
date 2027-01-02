import type { Metadata } from "next";
import Link from "next/link";
import { NeshLogo } from "@/components/brand/nesh-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export const metadata: Metadata = {
  title: "Privacy Policy — NeshCRM",
  description:
    "Privacy Policy explaining how NeshCRM accesses, uses, stores, protects, and deletes your account and Google Calendar data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#111827] flex flex-col">
      <header className="border-b border-gray-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <NeshLogo size={28} />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/terms"
              className="text-gray-600 hover:text-[#4500A0] transition-colors"
            >
              Terms
            </Link>
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-lg bg-[#4500A0] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#36007D] transition-colors"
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
              Last updated: January 2, 2027 &bull; NeshCRM (
              <a
                href="https://neshcrm.dhineshbuilds.com"
                className="text-[#4500A0] hover:underline"
              >
                https://neshcrm.dhineshbuilds.com
              </a>
              )
            </p>
          </div>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              1. Data Accessed (Information We Collect)
            </h2>
            <p>
              When you sign in to NeshCRM using Google OAuth, we access the
              following Google user data based on the permissions you grant:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Basic Google Profile Data</strong> (
                <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                  openid
                </code>
                ,{" "}
                <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                  email
                </code>
                ,{" "}
                <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                  profile
                </code>
                ): your name, email address, and profile picture to authenticate
                your session and identify you within workspaces.
              </li>
              <li>
                <strong>Google Calendar Events Data</strong> (
                <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-800">
                  https://www.googleapis.com/auth/calendar.events
                </code>
                ): access to create, update, and delete calendar events (and
                associated Google Meet conference links) on your primary Google
                Calendar when you explicitly schedule, edit, or delete a meeting
                inside NeshCRM.
              </li>
              <li>
                <strong>Workspace CRM Data:</strong> B2B/B2C leads, contacts,
                activity notes, meetings, daily summaries, and feedback records
                that you voluntarily enter into your workspace.
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              2. Data Usage &amp; Limited Use Compliance
            </h2>
            <p>
              We use your Google user data strictly to provide user-facing CRM
              functionality:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Authenticating your account and enforcing workspace-level access
                permissions.
              </li>
              <li>
                Creating, rescheduling, or deleting Google Calendar events and
                auto-generating Google Meet links only when you initiate those
                actions in NeshCRM&apos;s Meetings scheduler.
              </li>
            </ul>
            <p>
              NeshCRM&apos;s use and transfer to any other app of information
              received from Google APIs adheres to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#4500A0] hover:underline"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We{" "}
              <strong>never</strong> use Google user data for targeted or
              personalized advertising, credit-worthiness evaluation, data
              brokering, or training artificial intelligence / machine learning
              (AI/ML) models.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              3. Data Sharing &amp; Third-Party Subprocessors
            </h2>
            <p>
              We do <strong>not</strong> sell, rent, or trade your Google user
              data or CRM records to any third parties, advertisers, data
              brokers, or external AI providers. Data is processed only through
              essential infrastructure subprocessors required to operate NeshCRM:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Vercel Inc.:</strong> Secure HTTPS web application
                hosting and serverless execution.
              </li>
              <li>
                <strong>Neon Inc.:</strong> Managed, encrypted PostgreSQL
                database storage for workspace records and OAuth session tokens.
              </li>
              <li>
                <strong>Google LLC (Google Calendar API):</strong> Executed
                directly on your behalf when syncing scheduled meetings and
                sending calendar invitations to attendees you specify.
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              4. Data Storage &amp; Security Safeguards
            </h2>
            <p>
              We protect Google user data and workspace records using concrete
              technical safeguards:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Encryption in transit:</strong> All traffic between your
                browser, NeshCRM servers, Neon PostgreSQL, and Google APIs is
                encrypted via HTTPS / TLS 1.2+.
              </li>
              <li>
                <strong>Encryption at rest:</strong> Database storage (including
                OAuth tokens and CRM data) is encrypted at rest (AES-256) on
                Neon managed PostgreSQL infrastructure.
              </li>
              <li>
                <strong>Access controls:</strong> Workspaces are logically
                isolated with strict server-side role checks (Owner, Admin,
                Editor, Viewer), and workspace invitations use SHA-256 hashed
                expiring tokens.
              </li>
            </ul>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              5. Data Retention, Revoking Access &amp; Deletion
            </h2>
            <p>
              <strong>Retention:</strong> We store only the Google Calendar
              event ID and generated Google Meet URL on meetings you create in
              NeshCRM (we do not scrape or store external calendar history).
              Account information, OAuth tokens, and workspace data are retained
              only while your NeshCRM account remains active. Deleting a synced
              meeting inside NeshCRM immediately removes it from our database
              and sends a deletion request to Google Calendar.
            </p>
            <p>
              <strong>Revoking Google Access:</strong> You may revoke
              NeshCRM&apos;s access to your Google account at any time via your{" "}
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#4500A0] hover:underline"
              >
                Google Account Permissions page
              </a>
              .
            </p>
            <p>
              <strong>Account &amp; Data Deletion:</strong> You can request
              complete deletion of your NeshCRM account, stored OAuth tokens,
              and associated workspace data at any time by emailing{" "}
              <a
                href="mailto:dhineshbuilder@gmail.com"
                className="font-medium text-[#4500A0] hover:underline"
              >
                dhineshbuilder@gmail.com
              </a>{" "}
              from your registered email address. All requested user data is
              permanently deleted from active databases within{" "}
              <strong>7 business days</strong>.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">6. Contact</h2>
            <p>
              For any privacy questions, data access requests, or deletion
              requests regarding NeshCRM, please contact{" "}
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
        <Link href="/" className="hover:text-[#4500A0] hover:underline">
          Home
        </Link>
        <span> &bull; </span>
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
