export interface WorkspaceItem {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
}

export interface WorkspaceSummary extends WorkspaceItem {
  b2bCount: number;
  b2cCount: number;
}
