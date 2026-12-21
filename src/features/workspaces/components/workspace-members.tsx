"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import {
  UserPlus,
  Trash2,
  ArrowRightLeft,
  X,
  Users,
  LogOut,
  Mail,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  INVITABLE_ROLES,
  WORKSPACE_ROLE_LABELS,
  WORKSPACE_ROLE_STYLES,
  type WorkspaceRole,
} from "@/config/constants";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  inviteMember,
  resendInvite,
  updateMemberRole,
  removeMember,
  leaveWorkspace,
  transferOwnership,
} from "@/features/workspaces/actions";
import type { WorkspaceMemberItem } from "@/features/workspaces/types";

export function WorkspaceMembers({
  workspaceId,
  workspaceName,
  currentUserId,
  currentRole,
  members,
}: {
  workspaceId: number;
  workspaceName: string;
  currentUserId: string;
  currentRole: WorkspaceRole;
  members: WorkspaceMemberItem[];
}) {
  const [showInvite, setShowInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteFeedback, setInviteFeedback] = useState<{
    type: "success" | "warning";
    message: string;
    inviteUrl?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [transferTarget, setTransferTarget] =
    useState<WorkspaceMemberItem | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const [isPending, startTransition] = useTransition();

  const canManage = currentRole === "owner" || currentRole === "admin";
  const isOwner = currentRole === "owner";

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#4500A0]" />
          <h2 className="text-sm font-semibold text-gray-900">
            Members ({members.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {!isOwner && (
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await leaveWorkspace(workspaceId);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setInviteError(null);
                setShowInvite(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4500A0] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Invite member
            </button>
          )}
        </div>
      </div>

      {/* Inline Invite Feedback Banner (with Copy Invite Link) */}
      {inviteFeedback && (
        <div
          className={`flex flex-col gap-2 border-b px-6 py-3 text-xs sm:flex-row sm:items-center sm:justify-between ${
            inviteFeedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {inviteFeedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            )}
            <span>{inviteFeedback.message}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {inviteFeedback.inviteUrl && (
              <button
                type="button"
                onClick={() => copyLink(inviteFeedback.inviteUrl!)}
                className="inline-flex items-center gap-1 rounded-lg border border-current/20 bg-white px-2.5 py-1 text-[11px] font-semibold transition hover:bg-gray-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy invite link
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setInviteFeedback(null)}
              className="rounded p-1 hover:bg-black/5 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Straight-line Members Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
            <tr className="divide-x divide-gray-200">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="w-36 px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {members.map((member) => {
              const isSelf = member.userId === currentUserId;
              const isMemberOwner = member.role === "owner";
              const initial = (member.name || member.email)
                .charAt(0)
                .toUpperCase();

              return (
                <tr key={member.id} className="divide-x divide-gray-100">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      {member.image ? (
                        <Image
                          src={member.image}
                          alt={member.name || member.email}
                          width={28}
                          height={28}
                          className="h-7 w-7 rounded-full border border-gray-200 object-cover"
                        />
                      ) : (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3ECFF] text-xs font-semibold text-[#4500A0]">
                          {initial}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {member.name || member.email}
                          {isSelf && (
                            <span className="ml-1.5 text-[11px] font-normal text-gray-400">
                              (you)
                            </span>
                          )}
                        </p>
                        {member.name && (
                          <p className="truncate text-xs text-gray-400">
                            {member.email}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    {canManage && !isMemberOwner ? (
                      <select
                        value={member.role}
                        disabled={isPending}
                        onChange={(e) =>
                          startTransition(async () => {
                            await updateMemberRole(
                              workspaceId,
                              member.id,
                              e.target.value
                            );
                          })
                        }
                        aria-label={`Role for ${member.email}`}
                        className={`rounded-full border border-transparent px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset cursor-pointer focus:outline-none ${
                          WORKSPACE_ROLE_STYLES[member.role] ??
                          WORKSPACE_ROLE_STYLES.viewer
                        }`}
                      >
                        {INVITABLE_ROLES.map((r) => (
                          <option
                            key={r}
                            value={r}
                            className="bg-white text-gray-900"
                          >
                            {WORKSPACE_ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                          WORKSPACE_ROLE_STYLES[member.role] ??
                          WORKSPACE_ROLE_STYLES.viewer
                        }`}
                      >
                        {WORKSPACE_ROLE_LABELS[member.role] ?? member.role}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        member.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {member.status === "active" ? "Active" : "Pending"}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {canManage && member.status === "pending" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await resendInvite(
                                workspaceId,
                                member.id
                              );
                              if (!res.ok) {
                                setInviteFeedback({
                                  type: "warning",
                                  message:
                                    res.error ?? "Failed to resend invite.",
                                });
                              } else if (res.emailSent) {
                                setInviteFeedback({
                                  type: "success",
                                  message: `Invitation email resent to ${member.email}.`,
                                  inviteUrl: res.inviteUrl,
                                });
                              } else {
                                setInviteFeedback({
                                  type: "warning",
                                  message:
                                    res.warning ??
                                    "Could not send email. Copy the invite link.",
                                  inviteUrl: res.inviteUrl,
                                });
                              }
                            })
                          }
                          title={`Resend invite email to ${member.email}`}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {isOwner &&
                        !isMemberOwner &&
                        member.status === "active" && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmName("");
                              setTransferTarget(member);
                            }}
                            title={`Transfer ownership to ${member.email}`}
                            className="rounded-lg p-1.5 text-gray-400 transition hover:bg-purple-50 hover:text-[#4500A0] cursor-pointer"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                          </button>
                        )}
                      {canManage && !isMemberOwner && !isSelf && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await removeMember(workspaceId, member.id);
                            })
                          }
                          title={`Remove ${member.email}`}
                          className="rounded-lg p-1.5 text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {(!canManage || isMemberOwner) && (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Invite Member Modal */}
      {showInvite && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setShowInvite(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Invite member
                </h3>
                <p className="text-[11px] text-gray-500">
                  We&rsquo;ll email a branded invite link to join{" "}
                  <strong>{workspaceName}</strong>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowInvite(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              action={async (fd) => {
                setInviteError(null);
                const email = String(fd.get("email") || "").trim();
                const result = await inviteMember(fd);
                if (!result.ok) {
                  setInviteError(result.error ?? "Failed to invite member.");
                  return;
                }
                setShowInvite(false);
                if (result.emailSent) {
                  setInviteFeedback({
                    type: "success",
                    message: `Invitation email sent to ${email}.`,
                    inviteUrl: result.inviteUrl,
                  });
                } else {
                  setInviteFeedback({
                    type: "warning",
                    message:
                      result.warning ??
                      "Invite created, but email could not be sent.",
                    inviteUrl: result.inviteUrl,
                  });
                }
              }}
              className="space-y-3"
            >
              <input type="hidden" name="workspaceId" value={workspaceId} />
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Google email address <span className="text-rose-500">*</span>
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  autoFocus
                  placeholder="teammate@gmail.com"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#4500A0] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Role
                </label>
                <select
                  name="role"
                  defaultValue="editor"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#4500A0] focus:bg-white focus:outline-none cursor-pointer"
                >
                  <option value="admin">
                    Admin — Can manage members, rename, and edit all records
                  </option>
                  <option value="editor">
                    Editor — Can add, edit, and delete B2B / B2C records
                  </option>
                  <option value="viewer">
                    Viewer — Read-only access to the workspace
                  </option>
                </select>
              </div>

              {inviteError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {inviteError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <SubmitButton pendingText="Sending invite...">
                  Send invite
                </SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Ownership Modal */}
      {transferTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs"
            onClick={() => setTransferTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-gray-900">
              Transfer ownership
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
              You are transferring ownership of{" "}
              <strong className="text-gray-800">{workspaceName}</strong> to{" "}
              <strong className="text-gray-800">
                {transferTarget.name || transferTarget.email}
              </strong>
              . You will become an <strong>Admin</strong>.
            </p>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Type <strong>{workspaceName}</strong> to confirm
              </label>
              <input
                type="text"
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={workspaceName}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#4500A0] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending || confirmName.trim() !== workspaceName}
                onClick={() =>
                  startTransition(async () => {
                    await transferOwnership(workspaceId, transferTarget.id);
                    setTransferTarget(null);
                  })
                }
                className="rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#36007D] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Transfer ownership
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
