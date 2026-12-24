export interface B2BRow {
  id: number;
  organization: string;
  segment: string;
  location: string | null;
  status: string;
  email?: string | null;
  decisionMaker?: string | null;
  searchContacts?: string[];
}

export interface B2BContactItem {
  id: number;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  notes: string | null;
}

export interface B2BConversationItem {
  id: number;
  contactName: string | null;
  label: string | null;
  activityDate: string | null;
  type: string;
  summary: string;
  createdAt: string;
}
