import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { CrmLayout } from "@/components/layout/crm-layout";
import {
  getWorkspaceById,
  getWorkspaceMembers,
} from "@/features/workspaces/queries";
import { WorkspaceMembers } from "@/features/workspaces/components/workspace-members";
import { WorkspaceSettings } from "@/features/workspaces/components/workspace-settings";

export default async function WorkspaceSettingsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawId } = await params;
  const workspaceId = Number(rawId);
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    notFound();
  }

  const [workspace, members] = await Promise.all([
    getWorkspaceById(userId, workspaceId),
    getWorkspaceMembers(workspaceId),
  ]);

  if (!workspace) {
    notFound();
  }

  const user = session.user;

  return (
    <CrmLayout workspaceId={workspaceId} title="Settings">
      <div className="mx-auto max-w-4xl space-y-6">
        <WorkspaceMembers
          workspaceId={workspaceId}
          workspaceName={workspace.name}
          currentUserId={userId}
          currentRole={workspace.role}
          members={members}
        />

        <WorkspaceSettings
          workspaceId={workspaceId}
          workspaceName={workspace.name}
          currentRole={workspace.role}
        />

        <section className="rounded-2xl border border-gray-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-gray-900">Your account</h2>
          <div className="mt-4 flex items-center gap-4">
            {user?.image ? (
              <Image
                src={user.image}
                alt={user.name || "User"}
                width={48}
                height={48}
                className="h-12 w-12 rounded-full border border-gray-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F3ECFF] text-base font-bold text-[#4500A0]">
                {(user?.name || user?.email || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {user?.name || "Signed-in User"}
              </p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
        </section>
      </div>
    </CrmLayout>
  );
}
