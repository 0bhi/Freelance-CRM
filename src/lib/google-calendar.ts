import { google } from "googleapis";
import { db } from "@/lib/db";

const CALENDAR_SCOPES = ["https://www.googleapis.com/auth/calendar.events"];

function getAppUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export function getGoogleAuthUrl(): string | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const oauth2 = new google.auth.OAuth2(
    clientId,
    clientSecret,
    `${getAppUrl()}/api/integrations/google/callback`,
  );

  return oauth2.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: CALENDAR_SCOPES,
  });
}

async function getAuthorizedClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const settings = await db.appSettings.findUnique({ where: { id: "default" } });
  if (!settings?.googleRefreshToken) return null;

  const oauth2 = new google.auth.OAuth2(
    clientId,
    clientSecret,
    `${getAppUrl()}/api/integrations/google/callback`,
  );

  oauth2.setCredentials({ refresh_token: settings.googleRefreshToken });
  return { oauth2, calendarId: settings.googleCalendarId };
}

export async function isGoogleCalendarConnected(): Promise<boolean> {
  const settings = await db.appSettings.findUnique({ where: { id: "default" } });
  return Boolean(settings?.googleRefreshToken);
}

export async function exchangeGoogleCode(code: string): Promise<void> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth is not configured");
  }

  const oauth2 = new google.auth.OAuth2(
    clientId,
    clientSecret,
    `${getAppUrl()}/api/integrations/google/callback`,
  );

  const { tokens } = await oauth2.getToken(code);
  if (!tokens.refresh_token) {
    throw new Error("Google did not return a refresh token. Revoke access and reconnect.");
  }

  await db.appSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      googleRefreshToken: tokens.refresh_token,
      googleConnectedAt: new Date(),
    },
    update: {
      googleRefreshToken: tokens.refresh_token,
      googleConnectedAt: new Date(),
    },
  });
}

export async function disconnectGoogleCalendar(): Promise<void> {
  await db.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {
      googleRefreshToken: null,
      googleConnectedAt: null,
    },
  });
}

type UpsertEventInput = {
  eventId: string | null;
  title: string;
  description: string;
  startDate: Date;
  endDate?: Date;
};

async function upsertCalendarEvent(input: UpsertEventInput): Promise<string | null> {
  const auth = await getAuthorizedClient();
  if (!auth) return null;

  const calendar = google.calendar({ version: "v3", auth: auth.oauth2 });
  const end = input.endDate ?? new Date(input.startDate.getTime() + 60 * 60 * 1000);

  const eventBody = {
    summary: input.title,
    description: input.description,
    start: { dateTime: input.startDate.toISOString() },
    end: { dateTime: end.toISOString() },
    reminders: {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: 60 },
        { method: "popup", minutes: 24 * 60 },
      ],
    },
  };

  if (input.eventId) {
    try {
      const updated = await calendar.events.update({
        calendarId: auth.calendarId,
        eventId: input.eventId,
        requestBody: eventBody,
      });
      return updated.data.id ?? input.eventId;
    } catch {
      // Event may have been deleted — create a new one
    }
  }

  const created = await calendar.events.insert({
    calendarId: auth.calendarId,
    requestBody: eventBody,
  });

  return created.data.id ?? null;
}

async function deleteCalendarEvent(eventId: string | null): Promise<void> {
  if (!eventId) return;
  const auth = await getAuthorizedClient();
  if (!auth) return;

  const calendar = google.calendar({ version: "v3", auth: auth.oauth2 });
  try {
    await calendar.events.delete({
      calendarId: auth.calendarId,
      eventId,
    });
  } catch {
    // Already deleted
  }
}

export async function syncClientFollowUpCalendar(params: {
  clientId: string;
  clientName: string;
  nextFollowUp: Date | null;
  existingEventId: string | null;
  appUrl: string;
}): Promise<string | null> {
  if (!params.nextFollowUp) {
    await deleteCalendarEvent(params.existingEventId);
    return null;
  }

  const followUp = new Date(params.nextFollowUp);
  followUp.setHours(10, 0, 0, 0);

  return upsertCalendarEvent({
    eventId: params.existingEventId,
    title: `Follow up: ${params.clientName}`,
    description: `CRM follow-up reminder for ${params.clientName}.\n\nOpen in CRM: ${params.appUrl}/clients/${params.clientId}`,
    startDate: followUp,
  });
}

export async function syncClientDeadlineCalendar(params: {
  clientId: string;
  clientName: string;
  projectDeadline: Date | null;
  existingEventId: string | null;
  appUrl: string;
}): Promise<string | null> {
  if (!params.projectDeadline) {
    await deleteCalendarEvent(params.existingEventId);
    return null;
  }

  const deadline = new Date(params.projectDeadline);
  deadline.setHours(9, 0, 0, 0);

  return upsertCalendarEvent({
    eventId: params.existingEventId,
    title: `Deadline: ${params.clientName}`,
    description: `Project deadline for ${params.clientName}.\n\nOpen in CRM: ${params.appUrl}/clients/${params.clientId}`,
    startDate: deadline,
  });
}

export async function syncInvoiceDueCalendar(params: {
  invoiceId: string;
  clientId: string;
  clientName: string;
  dueDate: Date;
  amount: string;
  existingEventId: string | null;
  appUrl: string;
}): Promise<string | null> {
  const due = new Date(params.dueDate);
  due.setHours(9, 0, 0, 0);

  return upsertCalendarEvent({
    eventId: params.existingEventId,
    title: `Invoice due: ${params.clientName} (${params.amount})`,
    description: `Invoice payment due for ${params.clientName}.\n\nOpen in CRM: ${params.appUrl}/clients/${params.clientId}`,
    startDate: due,
  });
}

export async function deleteInvoiceDueCalendar(eventId: string | null): Promise<void> {
  await deleteCalendarEvent(eventId);
}
