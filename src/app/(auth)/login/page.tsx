import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/lib/auth";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { NeshIcon } from "@/components/brand/nesh-logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied: "Your account is not authorized to access this CRM.",
  Configuration:
    "Google sign-in is not configured yet. Check your .env.local keys.",
  Default: "Unable to sign in. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user) {
    redirect("/");
  }

  const { error } = await searchParams;
  const errorMessage = error
    ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES.Default)
    : null;

  return (
    <main className="grid min-h-screen flex-1 lg:grid-cols-[1.1fr_1fr] bg-[#F8F9FC]">
      <section className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1B0A38] via-[#3A0C8A] to-[#6D28D9] p-12 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#A78BFA]/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#C4B5FD]/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <NeshIcon size={36} className="rounded-xl ring-1 ring-white/20 shadow-lg" />
          <span className="text-lg font-bold tracking-tight">
            Nesh<span className="text-[#C4B5FD]">CRM</span>
          </span>
        </div>

        <div className="relative z-10 max-w-md space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-purple-100 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Personal Outreach Workspace
            </div>
            <h2 className="text-4xl font-bold leading-tight tracking-tight">
              Turn scattered sheets into calm, clear deals.
            </h2>
            <p className="text-sm leading-relaxed text-purple-100/80">
              Manage your contacts, track every deal, and never miss a
              follow-up — all in one simple place.
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-white/90">
                Dashboard Overview
              </span>
              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                Live
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-[11px] text-purple-200/80">Leads</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums">240</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-[11px] text-purple-200/80">Active</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums">48</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-[11px] text-purple-200/80">Closed</p>
                <p className="mt-0.5 text-xl font-bold tabular-nums">19</p>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between rounded-lg bg-white/8 px-3 py-2 text-xs">
                <span className="font-medium text-white/90">
                  Acme Solutions
                </span>
                <span className="rounded-full bg-rose-400/25 px-2 py-0.5 text-[10px] font-semibold text-rose-100">
                  High Priority
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/8 px-3 py-2 text-xs">
                <span className="font-medium text-white/90">Nova Tech</span>
                <span className="rounded-full bg-amber-300/25 px-2 py-0.5 text-[10px] font-semibold text-amber-100">
                  Contacted
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-purple-200/80">
          <span>Lead Pipelines</span>
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-purple-300/50" />
          <span>Follow-up Reminders</span>
        </div>
      </section>

      <section className="relative flex flex-col items-center justify-center px-6 py-12 sm:px-12">
        <div className="absolute top-4 right-4 z-20 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-72 w-72 rounded-full bg-[#7C3AED]/10 blur-3xl"
        />

        <div className="relative z-10 w-full max-w-sm rounded-2xl border border-gray-200/80 bg-white/90 p-8 shadow-[0_12px_40px_-16px_rgba(69,0,160,0.12)] backdrop-blur-sm">
          <div className="flex flex-col items-center text-center">
            <NeshIcon
              size={52}
              className="mb-5 rounded-2xl shadow-[0_8px_24px_-6px_rgba(69,0,160,0.45)]"
            />
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Welcome to Nesh<span className="text-[#4500A0]">CRM</span>
            </h1>
            <p className="mt-1.5 text-sm text-gray-500">
              Sign in with Google to access your workspace
            </p>
          </div>

          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/" });
            }}
            className="mt-8"
          >
            <GoogleSignInButton />
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-center text-xs font-medium text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          <p className="mt-6 text-center text-[11px] text-gray-400">
            By continuing, you agree to our{" "}
            <Link
              href="/terms"
              className="font-medium text-gray-500 hover:text-[#4500A0] hover:underline"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="font-medium text-gray-500 hover:text-[#4500A0] hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
