import { google, calendar_v3 } from 'googleapis';
import { config } from '../config';
import type { CalendarEventInput } from '../types';

class CalendarService {
  private calendar: calendar_v3.Calendar | null = null;

  constructor() {
    const cid = config.google.clientId;
    const csec = config.google.clientSecret;
    const rtok = config.google.refreshToken;
    const isReal = (v?: string) => !!v && !v.startsWith('your_') && v.length > 10;

    if (isReal(cid) && isReal(csec) && isReal(rtok)) {
      const oauth2Client = new google.auth.OAuth2(cid, csec, config.google.redirectUri);
      oauth2Client.setCredentials({ refresh_token: rtok });
      this.calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    }
  }

  isConfigured(): boolean {
    return this.calendar !== null;
  }

  async getUpcomingEvents(days: number = 7): Promise<calendar_v3.Schema$Event[]> {
    if (!this.calendar) throw new Error('Calendar not configured');

    const now = new Date();
    const later = new Date();
    later.setDate(later.getDate() + days);

    const res = await this.calendar.events.list({
      calendarId: 'primary',
      timeMin: now.toISOString(),
      timeMax: later.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 50,
    });

    return res.data.items || [];
  }

  async getEventsForDate(date: Date): Promise<calendar_v3.Schema$Event[]> {
    if (!this.calendar) throw new Error('Calendar not configured');

    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const res = await this.calendar.events.list({
      calendarId: 'primary',
      timeMin: start.toISOString(),
      timeMax: end.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });

    return res.data.items || [];
  }

  async checkConflicts(startTime: Date, endTime: Date): Promise<calendar_v3.Schema$Event[]> {
    if (!this.calendar) return [];

    const res = await this.calendar.events.list({
      calendarId: 'primary',
      timeMin: startTime.toISOString(),
      timeMax: endTime.toISOString(),
      singleEvents: true,
    });

    return res.data.items || [];
  }

  async createEvent(input: CalendarEventInput): Promise<string> {
    if (!this.calendar) throw new Error('Calendar not configured');

    const event: calendar_v3.Schema$Event = {
      summary: input.title,
      description: input.description,
      start: {
        dateTime: input.startTime.toISOString(),
        timeZone: config.app.timezone,
      },
      end: {
        dateTime: (input.endTime || new Date(input.startTime.getTime() + 60 * 60 * 1000)).toISOString(),
        timeZone: config.app.timezone,
      },
      location: input.location,
    };

    const res = await this.calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    return res.data.id || '';
  }

  async deleteEvent(eventId: string): Promise<void> {
    if (!this.calendar) return;
    await this.calendar.events.delete({
      calendarId: 'primary',
      eventId,
    });
  }
}

export const calendarService = new CalendarService();
