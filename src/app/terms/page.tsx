import type { Metadata } from "next";
import Link from "next/link";
import { NeshLogo } from "@/components/brand/nesh-logo";

export const metadata: Metadata = {
  title: "Terms of Service — NeshCRM",
  description:
    "Terms of Service governing the use of NeshCRM, a multi-workspace CRM platform.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] text-[#111827] flex flex-col">
      <header className="border-b border-gray-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/login" className="hover:opacity-90 transition-opacity">
            <NeshLogo size={28} />
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/privacy"
              className="text-gray-600 hover:text-[#4500A0] transition-colors"
            >
              Privacy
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
              Terms of Service
            </h1>
            <p className="text-sm text-gray-500">
              Effective date: January 1, 2027 &bull; NeshCRM (neshcrm.dhineshbuilds.com)
            </p>
          </div>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using NeshCRM (&ldquo;the Service&rdquo;) at{" "}
              <a
                href="https://neshcrm.dhineshbuilds.com"
                className="font-medium text-[#4500A0] hover:underline"
              >
                neshcrm.dhineshbuilds.com
              </a>
              , you agree to be bound by these Terms of Service and our{" "}
              <Link
                href="/privacy"
                className="font-medium text-[#4500A0] hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              2. Accounts &amp; Workspaces
            </h2>
            <p>
              Access to NeshCRM requires signing in with an authorized Google
              account. Workspace owners and administrators are responsible for
              managing member invitations, roles, and the accuracy of the data
              stored within their workspaces.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              3. Acceptable Use
            </h2>
            <p>
              You agree to use NeshCRM only for lawful CRM, outreach, scheduling,
              and internal team management purposes. You must not attempt to access
              other users&apos; workspaces without authorization, disrupt service
              availability, or misuse integrated Google APIs.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              4. Third-Party Integrations
            </h2>
            <p>
              NeshCRM integrates with Google OAuth and Google Calendar to provide
              authentication and meeting scheduling features. Your use of Google
              services through NeshCRM is also subject to Google&apos;s own terms and
              policies.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">
              5. Service Availability &amp; Liability
            </h2>
            <p>
              NeshCRM is provided on an &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo; basis without warranties of any kind. We may update,
              modify, or discontinue features as the product evolves. To the extent
              permitted by law, we are not liable for any indirect or consequential
              damages resulting from your use of the Service.
            </p>
          </section>

          <section className="space-y-3 text-sm leading-relaxed text-gray-700">
            <h2 className="text-lg font-semibold text-gray-900">6. Contact</h2>
            <p>
              If you have questions about these Terms, please contact{" "}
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
