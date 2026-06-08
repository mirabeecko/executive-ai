import { connect } from 'imap-simple';
import { simpleParser } from 'mailparser';
import { config } from '../config';
import type { GmailMessage } from '../types';

class ImapService {
  private user: string;
  private password: string;

  constructor() {
    this.user = config.gmail.user;
    this.password = config.gmail.appPassword.replace(/\s/g, '');
  }

  isConfigured(): boolean {
    return !!this.user && !!this.password && this.password.length >= 16;
  }

  async getUnreadMessages(maxResults: number = 20): Promise<GmailMessage[]> {
    if (!this.isConfigured()) {
      throw new Error('IMAP not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD in .env');
    }

    const connection = await connect({
      imap: {
        user: this.user,
        password: this.password,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
        authTimeout: 3000,
      },
    });

    try {
      await connection.openBox('INBOX');

      // Search for unread messages
      const criteria = ['UNSEEN'];
      const fetchOptions = {
        bodies: ['HEADER.FIELDS (FROM TO SUBJECT DATE)', 'TEXT'],
        struct: true,
      };

      const messages = await connection.search(criteria, fetchOptions);
      const results: GmailMessage[] = [];

      for (const item of messages.slice(0, maxResults)) {
        const all = item.parts.find((p: any) => p.which === 'TEXT');
        const header = item.parts.find((p: any) => p.which === 'HEADER.FIELDS (FROM TO SUBJECT DATE)');

        const body = all?.body || '';
        const headerBody = header?.body || '';

        // Parse headers
        const sender = this.extractHeader(headerBody, 'From') || '';
        const recipient = this.extractHeader(headerBody, 'To') || '';
        const subject = this.extractHeader(headerBody, 'Subject') || '';
        const dateStr = this.extractHeader(headerBody, 'Date') || '';

        // Parse body for snippet
        let snippet = '';
        try {
          const parsed = await simpleParser(body);
          snippet = (parsed.text || parsed.textAsHtml || subject).substring(0, 300);
        } catch {
          snippet = body.substring(0, 300);
        }

        results.push({
          id: item.attributes?.uid?.toString() || '',
          threadId: item.attributes?.uid?.toString() || '',
          sender,
          recipient,
          subject,
          snippet,
          body: body.substring(0, 10000),
          date: new Date(dateStr),
        });

        // Mark as read (SEEN)
        await connection.addFlags(item.attributes.uid, ['\\Seen']);
      }

      return results;
    } finally {
      connection.end();
    }
  }

  async addLabel(uid: string, label: string): Promise<void> {
    if (!this.isConfigured()) return;

    const connection = await connect({
      imap: {
        user: this.user,
        password: this.password,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
        authTimeout: 3000,
      },
    });

    try {
      await connection.openBox('INBOX');
      // Gmail IMAP maps flags to labels automatically
      await connection.addFlags(uid, [label]);
    } catch (err) {
      console.error(`Failed to add label ${label} to ${uid}:`, err);
    } finally {
      connection.end();
    }
  }

  private extractHeader(raw: string, field: string): string {
    const regex = new RegExp(`${field}:\\s*(.+?)(?:\\r?\\n|$)`, 'i');
    const match = raw.match(regex);
    return match ? match[1].trim() : '';
  }
}

export const imapService = new ImapService();
