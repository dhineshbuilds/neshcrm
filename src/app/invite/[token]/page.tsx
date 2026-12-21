import Link from "next/link";
import { eq } from "drizzle-orm";
import { AlertCircle, ArrowRight, CheckCircle2, LogOut } from "lucide-react";
import { db } from "@/db";
import { users, workspaceMembers, workspaces } from "@/db/schema";
import { getSession, signIn, signOut } from "@/lib/auth";
import { hashInviteToken, isInviteExpired } from "@/lib/invite-token";
import {
  WORKSPACE_ROLE_LABELS,
  WORKSPACE_ROLE_STYLES,
  type WorkspaceRole,
} from "@/config/constants";
import { NeshIcon } from "@/components/brand/nesh-logo";
import { SubmitButton } from "@/components/ui/submit-button";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
import { acceptInviteByToken } from "@/features/workspaces/actions";

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await getSession();
  const signedInEmail = session?.user?.email?.trim().toLowerCase() ?? null;

  const tokenHash = hashInviteToken(token);
  const rows = db
    ? await db
        .select({
          id: workspaceMembers.id,
          workspaceId: workspaceMembers.workspaceId,
          workspaceName: workspaces.name,
          invitedEmail: workspaceMembers.email,
          role: workspaceMembers.role,
          status: workspaceMembers.status,
          inviteExpiresAt: workspaceMembers.inviteExpiresAt,
          inviterName: users.name,
          inviterEmail: users.email,
        })
        .from(workspaceMembers)
        .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
        .leftJoin(users, eq(workspaceMembers.invitedBy, users.id))
        .where(eq(workspaceMembers.inviteTokenHash, tokenHash))
        .limit(1)
    : [];

  const invite = rows[0];
  const isExpired = invite ? isInviteExpired(invite.inviteExpiresAt) : false;

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-gradient-to-br from-[#F8F9FC] via-[#F3ECFF]/60 to-[#F8F9FC] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-8 shadow-[0_12px_40px_-16px_rgba(69,0,160,0.14)]">
        <div className="flex flex-col items-center text-center">
          <NeshIcon
            size={48}
            className="mb-4 rounded-2xl shadow-[0_8px_24px_-6px_rgba(69,0,160,0.4)]"
          />

          {/* Invalid or Revoked */}
          {!invite && (
            <>
              <div className="mt-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h1 className="mt-3 text-xl font-bold tracking-tight text-gray-900">
                Invitation not found
              </h1>
              <p className="mt-1.5 text-sm text-gray-500">
                This invitation link is invalid, already used, or was revoked.
                Ask your admin to resend a fresh invite.
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#4500A0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#36007D]"
              >
                Go to NeshCRM
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}

          {/* Expired */}
          {invite && isExpired && invite.status === "pending" && (
            <>
              <div className="mt-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <AlertCircle className="h-5 w-5" />
              </div>
              <h1 className="mt-3 text-xl font-bold tracking-tight text-gray-900">
                Invitation expired
              </h1>
              <p className="mt-1.5 text-sm text-gray-500">
                Your invitation to{" "}
                <strong className="text-gray-800">
                  {invite.workspaceName}
                </strong>{" "}
                has expired. Ask an admin to click <strong>Resend</strong> in
                Settings.
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                Back to NeshCRM
              </Link>
            </>
          )}

          {/* Already Accepted */}
          {invite && invite.status === "active" && (
            <>
              <div className="mt-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h1 className="mt-3 text-xl font-bold tracking-tight text-gray-900">
                Already a member
              </h1>
              <p className="mt-1.5 text-sm text-gray-500">
                You already joined{" "}
                <strong className="text-gray-800">
                  {invite.workspaceName}
                </strong>
                .
              </p>
              <Link
                href={`/w/${invite.workspaceId}`}
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#4500A0] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#36007D]"
              >
                Open Organization
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}

          {/* Valid Pending Invite */}
          {invite && invite.status === "pending" && !isExpired && (
            <>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4500A0]">
                Team Invitation
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900">
                Join {invite.workspaceName}
              </h1>
              <p className="mt-2 text-sm text-gray-500">
                <strong className="text-gray-800">
                  {invite.inviterName || invite.inviterEmail || "A teammate"}
                </strong>{" "}
                invited{" "}
                <strong className="text-gray-800">{invite.invitedEmail}</strong>{" "}
                to join as:
              </p>

              <span
                className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                  WORKSPACE_ROLE_STYLES[invite.role] ??
                  WORKSPACE_ROLE_STYLES.viewer
                }`}
              >
                {WORKSPACE_ROLE_LABELS[invite.role as WorkspaceRole] ??
                  invite.role}
              </span>

              {/* State 1: Not signed in */}
              {!signedInEmail && (
                <div className="mt-7 w-full space-y-3">
                  <p className="text-xs text-gray-500">
                    Sign in with Google using{" "}
                    <strong className="text-gray-700">
                      {invite.invitedEmail}
                    </strong>{" "}
                    to accept.
                  </p>
                  <form
                    action={async () => {
                      "use server";
                      await signIn("google", {
                        redirectTo: `/invite/${token}`,
                      });
                    }}
                  >
                    <GoogleSignInButton />
                  </form>
                </div>
              )}

              {/* State 2: Signed in with WRONG email */}
              {signedInEmail &&
                signedInEmail !== invite.invitedEmail.toLowerCase() && (
                  <div className="mt-6 w-full space-y-4">
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-left text-xs text-amber-800"
                    >
                      This invite was sent to{" "}
                      <strong>{invite.invitedEmail}</strong>, but you&rsquo;re
                      signed in as <strong>{signedInEmail}</strong>. Please
                      switch accounts to accept.
                    </div>
                    <form
                      action={async () => {
                        "use server";
                        await signOut({ redirectTo: `/invite/${token}` });
                      }}
                    >
                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out & switch account
                      </button>
                    </form>
                  </div>
                )}

              {/* State 3: Signed in with MATCHING email */}
              {signedInEmail &&
                signedInEmail === invite.invitedEmail.toLowerCase() && (
                  <form
                    action={acceptInviteByToken}
                    className="mt-7 w-full space-y-3"
                  >
                    <input type="hidden" name="token" value={token} />
                    <SubmitButton
                      pendingText="Joining..."
                      className="w-full rounded-xl bg-[#4500A0] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#36007D] cursor-pointer"
                    >
                      Join Organization
                    </SubmitButton>
                    <p className="text-[11px] text-gray-400">
                      Signed in as {signedInEmail}
                    </p>
                  </form>
                )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
