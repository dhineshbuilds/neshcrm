import { redirect } from "next/navigation";

export default async function LegacyFollowupsRedirect({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = await params;
  redirect(`/w/${workspaceId}/meetings`);
}
