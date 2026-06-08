import { createBot } from './handlers/telegram';
import { startScheduler } from './services/scheduler';
import { config } from './config';

// Global error handlers — prevent crashes
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught exception:', err);
});
process.on('unhandledRejection', (err) => {
  console.error('[FATAL] Unhandled rejection:', err);
});

console.log('🤖 Osobní ředitel (Executive AI) startuje...');
console.log(`⏰ Časová zóna: ${config.app.timezone}`);
console.log(`📧 Gmail: ${process.env.GOOGLE_CLIENT_ID ? 'připojen' : 'nepřipojen'}`);
console.log(`📅 Kalendář: ${process.env.GOOGLE_CLIENT_ID ? 'připojen' : 'nepřipojen'}`);

const bot = createBot();

// Start daily briefing scheduler if chat ID is configured
if (config.telegram.adminChatId) {
  const chatId = parseInt(config.telegram.adminChatId, 10);
  startScheduler(bot, chatId);
} else {
  console.log('ℹ️ Scheduler neaktivní — nastav TELEGRAM_ADMIN_CHAT_ID pro automatický briefing');
}

console.log('✅ Bot běží. Čekám na zprávy...');

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Vypínám bota...');
  bot.stopPolling();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Vypínám bota...');
  bot.stopPolling();
  process.exit(0);
});
