import TelegramBot from 'node-telegram-bot-api';

/**
 * Escapes special Markdown characters for Telegram parse_mode: 'Markdown'
 */
export function escapeMarkdown(text: string): string {
  return text
    .replace(/_/g, '\\_')
    .replace(/\*/g, '\\*')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/~/g, '\\~')
    .replace(/`/g, '\\`')
    .replace(/>/g, '\\>')
    .replace(/#/g, '\\#')
    .replace(/\+/g, '\\+')
    .replace(/-/g, '\\-')
    .replace(/=/g, '\\=')
    .replace(/\|/g, '\\|')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\./g, '\\.')
    .replace(/!/g, '\\!');
}

/**
 * Safe sendMessage wrapper that catches errors and falls back to plain text
 */
export async function safeSend(
  bot: TelegramBot,
  chatId: number,
  text: string,
  options?: TelegramBot.SendMessageOptions
): Promise<void> {
  try {
    await bot.sendMessage(chatId, text, options);
  } catch (error: any) {
    console.error('[sendMessage] Failed:', error.message || error);
    
    // If Markdown failed, try without parse_mode
    if (options?.parse_mode && error?.message?.includes('parse entities')) {
      try {
        const plainText = text
          .replace(/\*\*/g, '')
          .replace(/\*/g, '')
          .replace(/_/g, '')
          .replace(/`/g, '');
        await bot.sendMessage(chatId, plainText);
      } catch (err2: any) {
        console.error('[sendMessage] Fallback also failed:', err2.message);
      }
    }
  }
}
