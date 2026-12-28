export interface MeetingItem {
  id: string; // "m-<id>" for scheduled meetings, "a-<id>" for logged activity meetings
  dbId: number;
  source: "meeting" | "activity";
  title: string;
  type: "online_meeting" | "onsite_meeting";
  scheduledAt: string; // ISO
  locationOrLink: string | null;
  attendeeEmail: string | null;
  googleEventId: string | null;
  entityType: "b2b" | "b2c" | null;
  entityId: number | null;
  entityName: string | null;
  contactName: string | null;
  status: string;
  notes: string | null;
}

export interface MeetingTargetOption {
  value: string; // "b2b:<id>" | "b2c:<id>"
  label: string;
  name: string;
  entityType: "b2b" | "b2c";
  entityId: number;
  contactName: string | null;
  email: string | null;
}
