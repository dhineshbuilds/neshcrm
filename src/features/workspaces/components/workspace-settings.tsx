"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import {
  renameWorkspace,
  deleteWorkspace,
} from "@/features/workspaces/actions";
import type { WorkspaceRole } from "@/config/constants";

export function WorkspaceSettings({
  workspaceId,
  workspaceName,
  currentRole,
}: {
  workspaceId: number;
  workspaceName: string;
  currentRole: WorkspaceRole;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const canRename = currentRole === "owner" || currentRole === "admin";
  const isOwner = currentRole === "owner";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-6">
        <h2 className="text-sm font-semibold text-gray-900">
          Organization name
        </h2>
        <form
          action={renameWorkspace}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input type="hidden" name="workspaceId" value={workspaceId} />
          <input
            name="name"
            required
            disabled={!canRename}
            defaultValue={workspaceName}
            className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-[#4500A0] focus:bg-white focus:outline-none disabled:opacity-60"
          />
          {canRename && (
            <button
              type="submit"
              className="rounded-lg bg-[#4500A0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#36007D] cursor-pointer"
            >
              Save name
            </button>
          )}
        </form>
      </section>

      {isOwner && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-6">
          <h2 className="text-sm font-semibold text-rose-800">Danger zone</h2>
          <p className="mt-1 text-xs text-rose-700/80">
            Deleting <strong>{workspaceName}</strong> permanently removes all
            B2B organizations, people, conversations, and B2C contacts inside
            it.
          </p>

          {confirmDelete ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteWorkspace(workspaceId);
                  })
                }
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                Yes, delete permanently
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete organization
            </button>
          )}
        </section>
      )}
    </div>
  );
}
