import TelegramBot from 'node-telegram-bot-api';
import { config } from '../config';
import {
  handleDailyBriefing,
  handlePriorities,
  handleQuickWins,
  handleDeadlines,
  handleStagnant,
  handleProjects,
  handleTasks,
  handleFixTasks,
  handleAddProject,
  handleUpdateProject,
  handleRisks,
  handleEmails,
  handleSyncGmail,
  handleHelp,
  handleNaturalQuestion,
} from './commands';

export function createBot(): TelegramBot {
  const bot = new TelegramBot(config.telegram.token, { polling: true });

  // Commands
  bot.onText(/^\/briefing/, (msg) => handleDailyBriefing(bot, msg.chat.id));
  bot.onText(/^\/priority/, (msg) => handlePriorities(bot, msg.chat.id));
  bot.onText(/^\/quickwins/, (msg) => handleQuickWins(bot, msg.chat.id));
  bot.onText(/^\/deadlines/, (msg) => handleDeadlines(bot, msg.chat.id));
  bot.onText(/^\/stagnant/, (msg) => handleStagnant(bot, msg.chat.id));
  bot.onText(/^\/projects/, (msg) => handleProjects(bot, msg.chat.id));
  bot.onText(/^\/risks/, (msg) => handleRisks(bot, msg.chat.id));
  bot.onText(/^\/tasks/, (msg) => handleTasks(bot, msg.chat.id));
  bot.onText(/^\/emails/, (msg) => handleEmails(bot, msg.chat.id));
  bot.onText(/^\/syncgmail/, (msg) => handleSyncGmail(bot, msg.chat.id));
  bot.onText(/^\/fixtasks/, (msg) => handleFixTasks(bot, msg.chat.id));
  bot.onText(/^\/help/, (msg) => handleHelp(bot, msg.chat.id));
  bot.onText(/^\/start/, (msg) => {
    const id = msg.chat.id;
    const name = msg.from?.first_name || '';
    bot.sendMessage(
      id,
      `👋 Ahoj ${name}!\n\nTvoje chat ID je: ${id}\n\nPřidej ho do .env jako:\nTELEGRAM_ADMIN_CHAT_ID=${id}\n\nPak napiš /help pro seznam příkazů.`
    );
  });
  bot.onText(/^\/id/, (msg) => {
    bot.sendMessage(msg.chat.id, `🆔 Tvoje chat ID: ${msg.chat.id}`);
  });

  // Project management commands
  bot.onText(/^\/addproject/, (msg) => {
    if (!msg.text) return;
    handleAddProject(bot, msg.chat.id, msg.text);
  });

  bot.onText(/^\/update/, (msg) => {
    if (!msg.text) return;
    handleUpdateProject(bot, msg.chat.id, msg.text);
  });

  // Natural language questions
  const questionPatterns = [
    /co mám dnes dělat/i,
    /co mam dnes delat/i,
    /jaké jsou priority/i,
    /jake jsou priority/i,
    /na čem vydělám nejrychleji/i,
    /na cem vydelam nejrychleji/i,
    /jaké termíny mě čekají/i,
    /jake terminy me cekaji/i,
    /jaké projekty stagnují/i,
    /jake projekty stagnuji/i,
    /co mám dokončit tento týden/i,
    /co mam dokoncit tento tyden/i,
    /co mám dělat/i,
    /co mam delat/i,
    /co je důležité/i,
    /co je dulezite/i,
    /na čem pracovat/i,
    /na cem pracovat/i,
    /priority/i,
    /termíny/i,
    /terminy/i,
    /rizika/i,
    /úkoly/i,
    /ukoly/i,
    /emaily/i,
    /emaily/i,
    /nové emaily/i,
    /nove emaily/i,
    /zprávy/i,
    /zpravy/i,
    /maily/i,
    /nové maily/i,
    /nove maily/i,
    /co delat/i,
    /co udelat/i,
    /co mam udelat/i,
    /co mám udělat/i,
    /co udelat/i,
    /co udělat/i,
  ];

  // Track processed messages to avoid duplicates
  const processedMessages = new Set<number>();

  bot.on('message', (msg) => {
    if (!msg.text || msg.text.startsWith('/')) return;

    // Deduplication
    if (msg.message_id && processedMessages.has(msg.message_id)) return;
    if (msg.message_id) processedMessages.add(msg.message_id);

    const text = msg.text.trim().toLowerCase();

    // Ignore short greetings and noise
    const greetings = /^(ahoj|nazdar|čus|cus|zdar|hi|hello|hey|yo|ok|díky|diky|thanks|thx|sup)$/i;
    if (greetings.test(text)) return;

    // Only respond to actual questions or commands with keywords
    const isQuestion = questionPatterns.some(p => p.test(msg.text!));
    const hasQuestionMark = msg.text.includes('?');
    const isDirectQuestion = isQuestion || hasQuestionMark;

    if (isDirectQuestion) {
      handleNaturalQuestion(bot, msg.chat.id, msg.text);
    }
    // Otherwise: silently ignore (no spam)
  });

  // Error handling
  bot.on('polling_error', (error) => {
    console.error('Telegram polling error:', error);
  });

  return bot;
}
