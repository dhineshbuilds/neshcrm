export interface FeedbackItem {
  id: number;
  title: string;
  category: string;
  source: string;
  reportedBy: string | null;
  priority: string;
  status: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}
