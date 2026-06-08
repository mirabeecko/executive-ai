import TelegramBot from 'node-telegram-bot-api';
import { config } from '../config';
import { handleDailyBriefing } from '../handlers/commands';

/**
 * Simple scheduler that checks every minute if it's time for daily briefing.
 * In production, consider using a proper cron job or n8n workflow instead.
 */
export function startScheduler(bot: TelegramBot, chatId: number): void {
  const targetHour = config.app.dailyBriefingHour;
  let lastSentDate: string | null = null;

  console.log(`⏰ Scheduler nastaven na ${targetHour}:00`);

  const check = () => {
    const now = new Date();
    const hours = now.getHours();
    const today = now.toISOString().split('T')[0];

    if (hours === targetHour && lastSentDate !== today) {
      console.log(`📨 Posílám denní briefing (${today})`);
      handleDailyBriefing(bot, chatId)
        .then(() => {
          lastSentDate = today;
        })
        .catch((err) => {
          console.error('Chyba při posílání briefing:', err);
        });
    }
  };

  // Check every minute
  setInterval(check, 60 * 1000);
  check(); // Immediate check on startup
}
