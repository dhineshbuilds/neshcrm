export interface B2CRow {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  location: string | null;
  organization: string | null;
  program: string | null;
  paymentStatus: string;
  outreachStatus: string;
  notes: string | null;
}

export interface B2CConversationItem {
  id: number;
  label: string | null;
  activityDate: string | null;
  type: string;
  summary: string;
  createdAt: string;
}
