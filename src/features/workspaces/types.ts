import type { WorkspaceRole } from "@/config/constants";

export interface WorkspaceItem {
  id: number;
  name: string;
  slug: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface WorkspaceSummary extends WorkspaceItem {
  b2bCount: number;
  b2cCount: number;
}

export interface WorkspaceMemberItem {
  id: number;
  userId: string | null;
  name: string | null;
  email: string;
  image: string | null;
  role: WorkspaceRole;
  status: "active" | "pending";
  createdAt: string;
}
