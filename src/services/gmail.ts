import { google, gmail_v1 } from 'googleapis';
import { config } from '../config';
import type { GmailMessage } from '../types';

class GmailService {
  private gmail: gmail_v1.Gmail | null = null;

  constructor() {
    const cid = config.google.clientId;
    const csec = config.google.clientSecret;
    const rtok = config.google.refreshToken;
    const isReal = (v?: string) => !!v && !v.startsWith('your_') && v.length > 10;

    if (isReal(cid) && isReal(csec) && isReal(rtok)) {
      const oauth2Client = new google.auth.OAuth2(cid, csec, config.google.redirectUri);
      oauth2Client.setCredentials({ refresh_token: rtok });
      this.gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    }
  }

  isConfigured(): boolean {
    return this.gmail !== null;
  }

  async getUnreadMessages(maxResults: number = 20): Promise<GmailMessage[]> {
    if (!this.gmail) throw new Error('Gmail not configured');

    const res = await this.gmail.users.messages.list({
      userId: 'me',
      q: 'is:unread',
      maxResults,
    });

    const messages = res.data.messages || [];
    const details = await Promise.all(
      messages.map(m => this.getMessageDetails(m.id!))
    );

    return details.filter((m): m is GmailMessage => m !== null);
  }

  async getMessageDetails(messageId: string): Promise<GmailMessage | null> {
    if (!this.gmail) return null;

    try {
      const res = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full',
      });

      const payload = res.data.payload;
      if (!payload) return null;

      const headers = payload.headers || [];
      const sender = headers.find(h => h.name === 'From')?.value || '';
      const recipient = headers.find(h => h.name === 'To')?.value || '';
      const subject = headers.find(h => h.name === 'Subject')?.value || '';
      const dateStr = headers.find(h => h.name === 'Date')?.value || '';

      const body = this.extractBody(payload);
      const snippet = res.data.snippet || '';

      return {
        id: messageId,
        threadId: res.data.threadId || messageId,
        sender,
        recipient,
        subject,
        snippet,
        body,
        date: new Date(dateStr),
      };
    } catch (error) {
      console.error('Failed to get message details:', error);
      return null;
    }
  }

  private extractBody(payload: gmail_v1.Schema$MessagePart): string {
    if (payload.body?.data) {
      return Buffer.from(payload.body.data, 'base64').toString('utf-8');
    }

    if (payload.parts) {
      // Prefer plain text, fallback to html
      const textPart = payload.parts.find(p => p.mimeType === 'text/plain');
      const htmlPart = payload.parts.find(p => p.mimeType === 'text/html');
      
      const target = textPart || htmlPart;
      if (target?.body?.data) {
        return Buffer.from(target.body.data, 'base64').toString('utf-8');
      }

      // Check nested parts
      for (const part of payload.parts) {
        const nested = this.extractBody(part);
        if (nested) return nested;
      }
    }

    return '';
  }

  async sendReply(threadId: string, to: string, subject: string, body: string): Promise<void> {
    if (!this.gmail) throw new Error('Gmail not configured');

    const message = [
      `To: ${to}`,
      `Subject: ${subject}`,
      `In-Reply-To: ${threadId}`,
      `References: ${threadId}`,
      '',
      body,
    ].join('\n');

    const encoded = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    await this.gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw: encoded, threadId },
    });
  }

  async markAsRead(messageId: string): Promise<void> {
    if (!this.gmail) return;
    await this.gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: { removeLabelIds: ['UNREAD'] },
    });
  }
}

export const gmailService = new GmailService();
