import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const CALENDAR_API_BASE =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";

interface GoogleTokenInfo {
  accessToken: string;
  scope: string | null;
}

export interface CalendarEventInput {
  title: string;
  description?: string | null;
  scheduledAt: Date;
  durationMinutes?: number;
  isOnline: boolean;
  location?: string | null;
  attendeeEmail?: string | null;
}

export interface CalendarEventResult {
  eventId: string;
  meetLink: string | null;
  htmlLink: string | null;
}

function hasCalendarScope(scope: string | null | undefined): boolean {
  if (!scope) return false;
  return (
    scope.includes(CALENDAR_SCOPE) ||
    scope.includes("https://www.googleapis.com/auth/calendar")
  );
}

async function getValidGoogleAccessToken(
  userId: string
): Promise<GoogleTokenInfo | null> {
  if (!db || !userId) return null;

  const [acct] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  if (!acct || !hasCalendarScope(acct.scope)) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const isExpired = !acct.expires_at || acct.expires_at <= nowSec + 60;

  if (!isExpired && acct.access_token) {
    return { accessToken: acct.access_token, scope: acct.scope };
  }

  if (!acct.refresh_token) {
    return null;
  }

  const clientId = process.env.AUTH_GOOGLE_ID;
  const clientSecret = process.env.AUTH_GOOGLE_SECRET;
  if (!clientId || !clientSecret) return null;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: acct.refresh_token,
    }),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    scope?: string;
  };
  if (!data.access_token) return null;

  const newExpiresAt = nowSec + (data.expires_in ?? 3600);
  await db
    .update(accounts)
    .set({
      access_token: data.access_token,
      expires_at: newExpiresAt,
      scope: data.scope ?? acct.scope,
    })
    .where(
      and(
        eq(accounts.provider, acct.provider),
        eq(accounts.providerAccountId, acct.providerAccountId)
      )
    );

  return { accessToken: data.access_token, scope: data.scope ?? acct.scope };
}

export async function isGoogleCalendarConnected(
  userId: string
): Promise<boolean> {
  if (!db || !userId) return false;
  const [acct] = await db
    .select({ scope: accounts.scope, refreshToken: accounts.refresh_token, accessToken: accounts.access_token })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  if (!acct) return false;
  return Boolean(
    hasCalendarScope(acct.scope) && (acct.refreshToken || acct.accessToken)
  );
}

function parseAttendeeEmails(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;\s]+/)
    .map((e) => e.trim())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

function buildEventPayload(input: CalendarEventInput, includeConference: boolean) {
  const durationMs = (input.durationMinutes ?? 30) * 60 * 1000;
  const end = new Date(input.scheduledAt.getTime() + durationMs);

  const payload: Record<string, unknown> = {
    summary: input.title,
    description: input.description ?? undefined,
    start: {
      dateTime: input.scheduledAt.toISOString(),
      timeZone: "Asia/Kolkata",
    },
    end: {
      dateTime: end.toISOString(),
      timeZone: "Asia/Kolkata",
    },
  };

  if (!input.isOnline && input.location) {
    payload.location = input.location;
  }

  const emails = parseAttendeeEmails(input.attendeeEmail);
  if (emails.length > 0) {
    payload.attendees = emails.map((email) => ({ email }));
  }

  if (includeConference && input.isOnline) {
    payload.conferenceData = {
      createRequest: {
        requestId: crypto.randomUUID(),
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    };
  }

  return payload;
}

export async function createGoogleCalendarEvent(
  userId: string,
  input: CalendarEventInput
): Promise<CalendarEventResult | null> {
  const token = await getValidGoogleAccessToken(userId);
  if (!token) return null;

  const params = new URLSearchParams();
  if (input.isOnline) params.set("conferenceDataVersion", "1");
  if (parseAttendeeEmails(input.attendeeEmail).length > 0) {
    params.set("sendUpdates", "all");
  }

  const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildEventPayload(input, true)),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as {
    id?: string;
    hangoutLink?: string;
    htmlLink?: string;
    conferenceData?: {
      entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
    };
  };

  if (!data.id) return null;

  const meetLink =
    data.hangoutLink ??
    data.conferenceData?.entryPoints?.find(
      (ep) => ep.entryPointType === "video"
    )?.uri ??
    null;

  return {
    eventId: data.id,
    meetLink,
    htmlLink: data.htmlLink ?? null,
  };
}

export async function updateGoogleCalendarEvent(
  userId: string,
  eventId: string,
  input: CalendarEventInput
): Promise<boolean> {
  const token = await getValidGoogleAccessToken(userId);
  if (!token) return false;

  const params = new URLSearchParams();
  if (parseAttendeeEmails(input.attendeeEmail).length > 0) {
    params.set("sendUpdates", "all");
  }

  const res = await fetch(
    `${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}?${params.toString()}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildEventPayload(input, false)),
    }
  );

  return res.ok;
}

export async function deleteGoogleCalendarEvent(
  userId: string,
  eventId: string
): Promise<boolean> {
  const token = await getValidGoogleAccessToken(userId);
  if (!token) return false;

  const res = await fetch(
    `${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}?sendUpdates=all`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
      },
    }
  );

  return res.ok || res.status === 404 || res.status === 410;
}
