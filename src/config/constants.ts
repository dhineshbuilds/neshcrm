export const B2B_STATUSES = [
  "Not contacted",
  "Contacted",
  "Replied",
  "Demo scheduled",
  "Demo completed",
  "Trial started",
  "Converted",
  "Rejected",
] as const;

export type B2BStatus = (typeof B2B_STATUSES)[number];

export const B2B_SEGMENTS = [
  "College",
  "University",
  "IT / Startup",
  "Training institute",
  "Company",
] as const;

export const B2B_STATUS_STYLES: Record<string, string> = {
  "Not contacted": "bg-gray-100 text-gray-600 border-gray-200",
  Contacted: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Replied: "bg-purple-50 text-[#4500A0] border-purple-200",
  "Demo scheduled": "bg-blue-50 text-blue-700 border-blue-200",
  "Demo completed": "bg-teal-50 text-teal-700 border-teal-200",
  "Trial started": "bg-amber-50 text-amber-700 border-amber-200",
  Converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export const CONVERSATION_TYPES = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "online_meeting", label: "Online Meeting" },
  { value: "onsite_meeting", label: "On-site Meeting" },
  { value: "note", label: "Note" },
] as const;

export const CONVERSATION_TYPE_LABELS: Record<string, string> = {
  call: "Call",
  email: "Email",
  whatsapp: "WhatsApp",
  linkedin: "LinkedIn",
  meeting: "Meeting",
  online_meeting: "Online Meeting",
  onsite_meeting: "On-site Meeting",
  note: "Note",
};

export const CONVERSATION_TYPE_STYLES: Record<string, string> = {
  call: "bg-blue-50 text-blue-700",
  email: "bg-purple-50 text-[#4500A0]",
  whatsapp: "bg-emerald-50 text-emerald-700",
  linkedin: "bg-blue-50 text-[#0A66C2]",
  meeting: "bg-amber-50 text-amber-700",
  online_meeting: "bg-sky-50 text-sky-700",
  onsite_meeting: "bg-amber-50 text-amber-700",
  note: "bg-gray-100 text-gray-700",
};

export const B2C_PAYMENT_OPTIONS = [
  "Not Paid",
  "Paid",
  "Cash",
  "GPay",
] as const;

export const B2C_PAYMENT_STYLES: Record<string, string> = {
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cash: "bg-emerald-50 text-emerald-700 border-emerald-200",
  GPay: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Not Paid": "bg-rose-50 text-rose-700 border-rose-200",
};

export const B2C_CATEGORIES = [
  "Student",
  "Professional",
  "Freelancer",
  "Founder",
  "Other",
] as const;

export const B2C_CATEGORY_STYLES: Record<string, string> = {
  Student: "bg-sky-50 text-sky-700",
  Professional: "bg-indigo-50 text-indigo-700",
  Freelancer: "bg-amber-50 text-amber-700",
  Founder: "bg-purple-50 text-[#4500A0]",
  Other: "bg-gray-100 text-gray-600",
};

export const B2C_STATUSES = [
  "Not contacted",
  "Contacted",
  "Replied",
  "Interested",
  "Demo scheduled",
  "Demo completed",
  "Trial started",
  "Converted",
  "Rejected",
  "Bounced",
] as const;

export const B2C_OUTREACH_STYLES: Record<string, string> = {
  "Not contacted": "bg-gray-100 text-gray-600 border-gray-200",
  Contacted: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Replied: "bg-purple-50 text-[#4500A0] border-purple-200",
  Interested: "bg-sky-50 text-sky-700 border-sky-200",
  "Demo scheduled": "bg-blue-50 text-blue-700 border-blue-200",
  "Demo completed": "bg-teal-50 text-teal-700 border-teal-200",
  "Trial started": "bg-amber-50 text-amber-700 border-amber-200",
  Converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Bounced: "bg-rose-50 text-rose-700 border-rose-200",
  "Skipped (Typo)": "bg-amber-50 text-amber-700 border-amber-200",
};

export const WORKSPACE_ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const INVITABLE_ROLES = ["admin", "editor", "viewer"] as const;

export const WORKSPACE_ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export const WORKSPACE_ROLE_STYLES: Record<string, string> = {
  owner: "bg-[#F3ECFF] text-[#4500A0] ring-[#4500A0]/20",
  admin: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  editor: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  viewer: "bg-gray-100 text-gray-600 ring-gray-200",
};

export const MEETING_TYPES = [
  { value: "online_meeting", label: "Online Meeting" },
  { value: "onsite_meeting", label: "On-site Meeting" },
] as const;

export const MEETING_STATUSES = [
  "upcoming",
  "completed",
  "rescheduled",
  "cancelled",
] as const;

export type MeetingStatus = (typeof MEETING_STATUSES)[number];

export const MEETING_STATUS_LABELS: Record<string, string> = {
  upcoming: "Upcoming",
  completed: "Completed",
  rescheduled: "Rescheduled",
  cancelled: "Cancelled",
};

export const MEETING_STATUS_STYLES: Record<string, string> = {
  upcoming: "bg-indigo-50 text-indigo-700 border-indigo-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rescheduled: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

export const FEEDBACK_CATEGORIES = [
  "Bug",
  "Feature Request",
  "UX / Improvement",
  "Content",
  "Other",
] as const;

export const FEEDBACK_CATEGORY_STYLES: Record<string, string> = {
  Bug: "bg-rose-50 text-rose-700",
  "Feature Request": "bg-purple-50 text-[#4500A0]",
  "UX / Improvement": "bg-sky-50 text-sky-700",
  Content: "bg-amber-50 text-amber-700",
  Other: "bg-gray-100 text-gray-600",
};

export const FEEDBACK_SOURCES = [
  "B2C",
  "B2B",
  "Student",
  "College",
  "Internal",
] as const;

export const FEEDBACK_PRIORITIES = [
  "Low",
  "Medium",
  "High",
  "Critical",
] as const;

export const FEEDBACK_PRIORITY_STYLES: Record<string, string> = {
  Low: "bg-gray-100 text-gray-600 border-gray-200",
  Medium: "bg-sky-50 text-sky-700 border-sky-200",
  High: "bg-amber-50 text-amber-700 border-amber-200",
  Critical: "bg-rose-50 text-rose-700 border-rose-200",
};

export const FEEDBACK_STATUSES = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
] as const;

export const FEEDBACK_STATUS_STYLES: Record<string, string> = {
  Open: "bg-amber-50 text-amber-700 border-amber-200",
  "In Progress": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Closed: "bg-gray-100 text-gray-600 border-gray-200",
};
