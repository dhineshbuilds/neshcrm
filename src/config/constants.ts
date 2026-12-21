export const B2B_STATUSES = [
  "Not contacted",
  "Contacted",
  "Replied",
  "Demo scheduled",
  "Trial started",
  "Converted",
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
  "Trial started": "bg-amber-50 text-amber-700 border-amber-200",
  Converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export const CONVERSATION_TYPES = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "meeting", label: "Meeting" },
  { value: "note", label: "Note" },
] as const;

export const CONVERSATION_TYPE_STYLES: Record<string, string> = {
  call: "bg-blue-50 text-blue-700",
  email: "bg-purple-50 text-[#4500A0]",
  whatsapp: "bg-emerald-50 text-emerald-700",
  meeting: "bg-amber-50 text-amber-700",
  note: "bg-gray-100 text-gray-700",
};

export const B2C_PAYMENT_STYLES: Record<string, string> = {
  Cash: "bg-emerald-50 text-emerald-700",
  GPay: "bg-emerald-50 text-emerald-700",
  "Not Paid": "bg-rose-50 text-rose-700",
};

export const B2C_OUTREACH_STYLES: Record<string, string> = {
  Delivered: "bg-emerald-50 text-emerald-700",
  Bounced: "bg-rose-50 text-rose-700",
  "Skipped (Typo)": "bg-amber-50 text-amber-700",
  "Not contacted": "bg-gray-100 text-gray-600",
};
