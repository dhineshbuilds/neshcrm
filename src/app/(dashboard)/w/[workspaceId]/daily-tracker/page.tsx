import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDailyTrackerData } from "@/features/daily-tracker/queries";
import { DailyTrackerView } from "@/features/daily-tracker/components/daily-tracker-view";

export default async function DailyTrackerPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login");
  }

  const { workspaceId: rawId } = await params;
  const workspaceId = Number(rawId);
  if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
    notFound();
  }

  const data = await getDailyTrackerData(userId, workspaceId);

  return <DailyTrackerView workspaceId={workspaceId} data={data} />;
}
