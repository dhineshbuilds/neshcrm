import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { feedbackItems } from "@/db/schema";
import { getWorkspaceRole } from "@/lib/workspace-access";
import type { FeedbackItem } from "@/features/feedback/types";

export async function getWorkspaceFeedback(
  userId: string,
  workspaceId: number
): Promise<FeedbackItem[]> {
  if (!db || !userId || !workspaceId) return [];

  const role = await getWorkspaceRole(userId, workspaceId);
  if (!role) return [];

  const rows = await db
    .select({
      id: feedbackItems.id,
      title: feedbackItems.title,
      category: feedbackItems.category,
      source: feedbackItems.source,
      reportedBy: feedbackItems.reportedBy,
      priority: feedbackItems.priority,
      status: feedbackItems.status,
      description: feedbackItems.description,
      createdAt: feedbackItems.createdAt,
      updatedAt: feedbackItems.updatedAt,
    })
    .from(feedbackItems)
    .where(eq(feedbackItems.workspaceId, workspaceId))
    .orderBy(desc(feedbackItems.createdAt));

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}
