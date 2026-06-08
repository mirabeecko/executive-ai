import TelegramBot from 'node-telegram-bot-api';
import { supabaseService } from '../services/supabase';
import { aiService } from '../services/ai';
import { gmailService } from '../services/gmail';
import { imapService } from '../services/imap';
import { calendarService } from '../services/calendar';
import { 
  calculatePriorityScore, 
  getFinancialOpportunities, 
  getQuickWins, 
  getRisks,
  sortByPriority,
} from '../services/priority';
import { formatCzechDate, relativeDay, isOverdue, daysUntil } from '../utils/date';
import type { Project, Event as AppEvent } from '../types';

export async function handleDailyBriefing(bot: TelegramBot, chatId: number): Promise<void> {
  try {
    await bot.sendChatAction(chatId, 'typing');
  } catch {
    // ignore sendChatAction errors
  }

  try {
    const [projects, tasks, events, emails] = await Promise.all([
      supabaseService.getProjects('active'),
      supabaseService.getTasksWithDeadlines(7),
      calendarService.isConfigured() 
        ? calendarService.getUpcomingEvents(3).then(e => e.map(ev => ({
            id: ev.id || '',
            title: ev.summary || '',
            description: ev.description || '',
            start_time: ev.start?.dateTime || ev.start?.date || '',
            end_time: ev.end?.dateTime || ev.end?.date || '',
            type: 'meeting' as const,
            created_at: '',
          })))
        : supabaseService.getUpcomingEvents(3),
      supabaseService.getUnprocessedEmails(10),
    ]);

    const briefing = await aiService.generateDailyBriefing({ projects, tasks, events, emails });

    // Try to save briefing, but don't fail if DB has duplicate date
    try {
      await supabaseService.saveBriefing({
        date: new Date().toISOString().split('T')[0],
        raw_output: briefing,
        priorities: [],
        risks: [],
        opportunities: [],
        ignore_list: [],
        sent_at: new Date().toISOString(),
      });
    } catch (dbError: any) {
      console.log('[briefing] DB save skipped:', dbError.message || dbError);
    }

    await bot.sendMessage(chatId, briefing, { parse_mode: 'Markdown' });
  } catch (error: any) {
    const detail = error?.message || String(error);
    console.error('[briefing] ERROR:', detail);
    console.error(error);
    await bot.sendMessage(chatId, `❌ Chyba při generování briefing:\n\`${detail}\``);
  }
}

export async function handlePriorities(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const projects = await supabaseService.getProjects('active');
    const sorted = sortByPriority(projects);

    if (sorted.length === 0) {
      await bot.sendMessage(chatId, '📭 Žádné aktivní projekty.');
      return;
    }

    const lines = sorted.slice(0, 5).map((p, i) => {
      const score = `💰${p.revenue_potential} ⏱️${p.time_to_revenue}d 🔧${p.difficulty} 📊${p.priority_score}`;
      const deadline = p.deadline ? ` (termín: ${relativeDay(p.deadline)})` : '';
      const next = p.next_action ? `\n   ➡️ ${p.next_action}` : '';
      return `${i + 1}. *${p.name}*${deadline}\n   ${score}${next}`;
    });

    await bot.sendMessage(chatId, `📊 *Top priority*\n\n${lines.join('\n\n')}`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Priorities error:', error);
    await bot.sendMessage(chatId, '❌ Chyba při načítání priorit.');
  }
}

export async function handleQuickWins(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const projects = await supabaseService.getProjects('active');
    const wins = getQuickWins(projects);

    if (wins.length === 0) {
      await bot.sendMessage(chatId, '🐌 Žádné rychlé výhry. Všechny projekty jsou náročné nebo vzdálené.');
      return;
    }

    const lines = wins.map((p, i) => {
      const days = p.time_to_revenue <= 1 ? 'ihned' : `za ${p.time_to_revenue} dny`;
      return `${i + 1}. *${p.name}* — 💰${p.revenue_potential}, ${days}\n   ${p.next_action || 'Bez dalšího kroku'}`;
    });

    await bot.sendMessage(chatId, `⚡ *Nejbližší peníze*\n\n${lines.join('\n\n')}`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Quick wins error:', error);
    await bot.sendMessage(chatId, '❌ Chyba.');
  }
}

export async function handleDeadlines(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const [tasks, events] = await Promise.all([
      supabaseService.getTasksWithDeadlines(14),
      calendarService.isConfigured() 
        ? calendarService.getUpcomingEvents(14).then(e => e.map(ev => ({
            id: ev.id || '',
            title: ev.summary || '',
            description: ev.description || '',
            start_time: ev.start?.dateTime || ev.start?.date || '',
            end_time: ev.end?.dateTime || ev.end?.date || '',
            type: 'deadline' as const,
            created_at: '',
          })))
        : supabaseService.getUpcomingEvents(14),
    ]);

    const lines: string[] = [];

    if (tasks.length > 0) {
      lines.push('*Úkoly:*');
      tasks.forEach(t => {
        const overdue = t.deadline && isOverdue(t.deadline) ? ' 🔴' : '';
        lines.push(`• ${t.title} — ${t.deadline ? relativeDay(t.deadline) : 'bez termínu'}${overdue}`);
      });
    }

    if (events.length > 0) {
      if (lines.length > 0) lines.push('');
      lines.push('*Události:*');
      events.forEach(e => {
        lines.push(`• ${e.title} — ${relativeDay(e.start_time)}`);
      });
    }

    if (lines.length === 0) {
      await bot.sendMessage(chatId, '📅 Žádné termíny v příštích 14 dnech.');
      return;
    }

    await bot.sendMessage(chatId, `⏰ *Termíny*\n\n${lines.join('\n')}`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Deadlines error:', error);
    await bot.sendMessage(chatId, '❌ Chyba při načítání termínů.');
  }
}

export async function handleStagnant(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const projects = await supabaseService.getStagnantProjects(14);

    if (projects.length === 0) {
      await bot.sendMessage(chatId, '✅ Všechny projekty jsou aktivní a aktualizované.');
      return;
    }

    const lines = projects.map(p => {
      const updated = p.updated_at ? relativeDay(p.updated_at) : 'nikdy';
      return `• *${p.name}* — naposledy ${updated}\n  Další krok: ${p.next_action || 'není'}`;
    });

    await bot.sendMessage(chatId, `🐌 *Stagnující projekty*\n\n${lines.join('\n\n')}`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Stagnant error:', error);
    await bot.sendMessage(chatId, '❌ Chyba.');
  }
}

export async function handleProjects(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const projects = await supabaseService.getProjects();
    const active = projects.filter(p => p.status === 'active');
    const paused = projects.filter(p => p.status === 'paused');
    const completed = projects.filter(p => p.status === 'completed');

    const lines = [
      `📁 *Projekty*`,
      ``,
      `Aktivní: ${active.length}`,
      `Pozastavené: ${paused.length}`,
      `Dokončené: ${completed.length}`,
      ``,
      ...active.map(p => `• ${p.name} — ${p.next_action || 'bez dalšího kroku'}`),
    ];

    await bot.sendMessage(chatId, lines.join('\n'), { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Projects error:', error);
    await bot.sendMessage(chatId, '❌ Chyba.');
  }
}

export async function handleAddProject(bot: TelegramBot, chatId: number, text: string): Promise<void> {
  // Format: /addproject Název | Cíl | Termín | Výnos | Čas | Náročnost
  const parts = text.replace('/addproject', '').trim().split('|').map(s => s.trim());
  
  if (parts.length < 1) {
    await bot.sendMessage(
      chatId,
      '❌ Špatný formát. Použij:\n`/addproject Název | Cíl | YYYY-MM-DD | výnos(1-10) | čas_do_výnosu(dny) | náročnost(1-10)`',
      { parse_mode: 'Markdown' }
    );
    return;
  }

  try {
    const name = parts[0];
    const goal = parts[1] || '';
    const deadline = parts[2] || undefined;
    const revenue = parseInt(parts[3]) || 5;
    const timeToRev = parseInt(parts[4]) || 30;
    const difficulty = parseInt(parts[5]) || 5;

    const score = calculatePriorityScore({ revenue_potential: revenue, time_to_revenue: timeToRev, difficulty });

    const project = await supabaseService.createProject({
      name,
      goal,
      deadline,
      revenue_potential: revenue,
      time_to_revenue: timeToRev,
      difficulty,
      priority_score: score,
      status: 'active',
    });

    await bot.sendMessage(
      chatId,
      `✅ Projekt *${project.name}* vytvořen.\nPrioritní skóre: ${project.priority_score}`,
      { parse_mode: 'Markdown' }
    );
  } catch (error) {
    console.error('Add project error:', error);
    await bot.sendMessage(chatId, '❌ Chyba při vytváření projektu.');
  }
}

export async function handleUpdateProject(bot: TelegramBot, chatId: number, text: string): Promise<void> {
  // Format: /update ID | next_action = novy krok
  const withoutCmd = text.replace('/update', '').trim();
  const idMatch = withoutCmd.match(/^([0-9a-f-]+)/i);
  
  if (!idMatch) {
    await bot.sendMessage(chatId, '❌ Špatný formát. Použij:\n`/update PROJECT_ID | next_action = Novy krok`', { parse_mode: 'Markdown' });
    return;
  }

  const projectId = idMatch[1];
  const rest = withoutCmd.replace(projectId, '').replace(/^\s*\|\s*/, '').trim();
  
  const updates: Partial<Project> = {};
  const kvPairs = rest.split(',').map(s => s.trim());
  
  for (const pair of kvPairs) {
    const [key, ...valParts] = pair.split('=');
    const keyTrimmed = key.trim();
    const valTrimmed = valParts.join('=').trim();
    
    if (keyTrimmed === 'next_action') updates.next_action = valTrimmed;
    if (keyTrimmed === 'status') updates.status = valTrimmed as any;
    if (keyTrimmed === 'deadline') updates.deadline = valTrimmed;
    if (keyTrimmed === 'revenue') updates.revenue_potential = parseInt(valTrimmed);
    if (keyTrimmed === 'time') updates.time_to_revenue = parseInt(valTrimmed);
    if (keyTrimmed === 'difficulty') updates.difficulty = parseInt(valTrimmed);
  }

  try {
    const project = await supabaseService.updateProject(projectId, updates);
    
    // Recalculate score if relevant fields changed
    if (updates.revenue_potential !== undefined || updates.time_to_revenue !== undefined || updates.difficulty !== undefined) {
      const newScore = calculatePriorityScore({
        revenue_potential: project.revenue_potential,
        time_to_revenue: project.time_to_revenue,
        difficulty: project.difficulty,
      });
      await supabaseService.updateProject(projectId, { priority_score: newScore });
    }

    await bot.sendMessage(chatId, `✅ Projekt *${project.name}* aktualizován.`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Update error:', error);
    await bot.sendMessage(chatId, '❌ Chyba při aktualizaci.');
  }
}

export async function handleTasks(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const tasks = await supabaseService.getTasks({ status: 'todo' });
    const inProgress = await supabaseService.getTasks({ status: 'in_progress' });
    const blocked = await supabaseService.getTasks({ status: 'blocked' });
    const all = [...tasks, ...inProgress, ...blocked];

    if (all.length === 0) {
      await bot.sendMessage(chatId, '✅ Všechny úkoly jsou hotové!');
      return;
    }

    const lines: string[] = [];

    if (inProgress.length > 0) {
      lines.push('🔄 *V řešení:*');
      inProgress.forEach(t => {
        const dl = t.deadline ? ` (termín: ${relativeDay(t.deadline)})` : '';
        lines.push(`• ${t.title}${dl}`);
      });
      lines.push('');
    }

    if (blocked.length > 0) {
      lines.push('🚫 *Blokováno:*');
      blocked.forEach(t => {
        const dl = t.deadline ? ` (termín: ${relativeDay(t.deadline)})` : '';
        lines.push(`• ${t.title}${dl}`);
      });
      lines.push('');
    }

    if (tasks.length > 0) {
      lines.push(`📋 *K udělání (${tasks.length}):*`);
      tasks.slice(0, 20).forEach(t => {
        const dl = t.deadline ? ` (termín: ${relativeDay(t.deadline)})` : '';
        lines.push(`• ${t.title}${dl}`);
      });
      if (tasks.length > 20) {
        lines.push(`...a dalších ${tasks.length - 20}`);
      }
    }

    await bot.sendMessage(chatId, lines.join('\n'), { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Tasks error:', error);
    await bot.sendMessage(chatId, '❌ Chyba při načítání úkolů.');
  }
}

export async function handleFixTasks(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    // 1. Delete all generic "Dokončit další krok" tasks
    const { error: delError } = await supabaseService.deleteGenericTasks();
    if (delError) throw delError;

    // 2. Insert real tasks
    const realTasks = [
      { project: 'Komárka - Školy v přírodě', title: 'Oslovit 10 nových škol emailem', status: 'todo', priority: 8, deadline: '2025-06-15' },
      { project: 'Komárka - Sportovní soustředění', title: 'Kontaktovat 5 sportovních klubů', status: 'todo', priority: 7, deadline: '2025-06-20' },
      { project: 'Komárka - Ubytování', title: 'Aktualizovat ceník na sezónu', status: 'todo', priority: 6, deadline: '2025-06-01' },
      { project: 'Komárka - Trailpark', title: 'Revidovat tratě po zimě', status: 'in_progress', priority: 6, deadline: '2025-04-15' },
      { project: 'Komárka - Půjčovna čtyřkolek', title: 'Servis vozidel před sezónou', status: 'todo', priority: 5, deadline: '2025-04-01' },
      { project: 'Komárka - Akce pro veřejnost', title: 'Vytvořit harmonogram letních akcí', status: 'todo', priority: 7, deadline: '2025-05-15' },
      { project: 'WebDo24 - Prodej webů', title: 'Připravit 2 nabídky pro nové klienty', status: 'in_progress', priority: 9, deadline: '2025-06-10' },
      { project: 'WebDo24 - Marketing', title: 'Nastavit retargeting kampaně', status: 'todo', priority: 7, deadline: '2025-05-20' },
      { project: 'WebDo24 - Automatizace', title: 'Dokončit n8n integraci pro klienta', status: 'blocked', priority: 7, deadline: '2025-05-25' },
      { project: 'SheSkates - Reklamy', title: 'Optimalizovat kreativy pro Facebook', status: 'todo', priority: 6, deadline: '2025-05-05' },
      { project: 'SheSkates - Kurzy', title: 'Otevřít registrace na letní intenzivy', status: 'todo', priority: 7, deadline: '2025-04-25' },
      { project: 'SheSkates - Kempy', title: 'Spustit early bird registraci', status: 'in_progress', priority: 8, deadline: '2025-03-20' },
      { project: 'PPC Dashboard', title: 'Dokončit GA4 connector', status: 'in_progress', priority: 9, deadline: '2025-04-25' },
      { project: 'T-Mobile vysílač', title: 'Poslat právníkovi návrh smlouvy', status: 'todo', priority: 8, deadline: '2025-03-25' },
      { project: 'TJ Krupka - Členové', title: 'Poslat výzvu k aktualizaci údajů', status: 'todo', priority: 3, deadline: '2025-04-10' },
      { project: 'TJ Krupka - Projekty', title: 'Dokončit projektový záměr na dotaci', status: 'in_progress', priority: 6, deadline: '2025-03-28' },
      { project: 'Automatizace a AI', title: 'Dokončit Telegram bota a nasadit', status: 'in_progress', priority: 10, deadline: '2025-03-20' },
    ];

    let created = 0;
    for (const t of realTasks) {
      const project = await supabaseService.getProjectByName(t.project);
      if (!project) continue;
      
      const existing = await supabaseService.getTasks({ project_id: project.id, title: t.title });
      if (existing.length > 0) continue; // skip duplicates
      
      await supabaseService.createTask({
        project_id: project.id,
        title: t.title,
        status: t.status as any,
        priority: t.priority,
        deadline: t.deadline,
      });
      created++;
    }

    await bot.sendMessage(chatId, `✅ Hotovo!\n\n🗑️ Smazáno: generické "Dokončit další krok" úkoly\n✨ Vytvořeno: ${created} skutečných úkolů\n\nTeď zkus /tasks`);
  } catch (error) {
    console.error('Fix tasks error:', error);
    await bot.sendMessage(chatId, '❌ Chyba: ' + (error as Error).message);
  }
}

export async function handleRisks(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const projects = await supabaseService.getProjects('active');
    const risks = getRisks(projects);

    if (risks.length === 0) {
      await bot.sendMessage(chatId, '✅ Žádná zjevná rizika.');
      return;
    }

    const lines = risks.map(r => `• *${r.project.name}* — ${r.risk}`);
    await bot.sendMessage(chatId, `🚨 *Rizika*\n\n${lines.join('\n')}`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Risks error:', error);
    await bot.sendMessage(chatId, '❌ Chyba.');
  }
}

export async function handleEmails(bot: TelegramBot, chatId: number): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const emails = await supabaseService.getUnprocessedEmails(10);

    if (emails.length === 0) {
      const syncHint = gmailService.isConfigured()
        ? '\n\n💡 Pro stažení z Gmailu napiš /syncgmail'
        : '\n\n⚠️ Gmail není připojený. Pro sync nastav GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET a získej token přes `node scripts/setup-google.js`';
      await bot.sendMessage(chatId, `📭 Žádné emaily v databázi.${syncHint}`);
      return;
    }

    const lines = emails.map(e => {
      const important = e.is_important ? ' 🔴' : '';
      return `• *${e.category}*${important}\n${e.subject}\nOd: ${e.sender}`;
    });

    await bot.sendMessage(chatId, `📧 *Nepřečtené emaily*\n\n${lines.join('\n\n')}`, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Emails error:', error);
    await bot.sendMessage(chatId, '❌ Chyba.');
  }
}

export async function handleSyncGmail(bot: TelegramBot, chatId: number): Promise<void> {
  console.log('[syncgmail] Start');
  await bot.sendChatAction(chatId, 'typing');

  const useImap = imapService.isConfigured();
  const useApi = gmailService.isConfigured();
  console.log('[syncgmail] IMAP:', useImap, 'API:', useApi);

  if (!useImap && !useApi) {
    console.log('[syncgmail] Not configured');
    await bot.sendMessage(chatId, '⚠️ Gmail není nakonfigurován.\n\nMožnosti:\n1) IMAP: GMAIL_USER + GMAIL_APP_PASSWORD v .env\n2) API: GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET + GOOGLE_REFRESH_TOKEN v .env');
    return;
  }

  try {
    console.log('[syncgmail] Fetching messages...');
    const messages = useImap
      ? await imapService.getUnreadMessages(20)
      : await gmailService.getUnreadMessages(20);
    console.log('[syncgmail] Found', messages.length, 'messages');

    let imported = 0;

    for (const msg of messages) {
      console.log('[syncgmail] Processing:', msg.subject?.substring(0, 50));
      const analysis = await aiService.analyzeEmail(msg.subject, msg.body, msg.sender);
      
      await supabaseService.saveEmail({
        gmail_id: msg.id,
        thread_id: msg.threadId,
        sender: msg.sender,
        recipient: msg.recipient,
        subject: msg.subject,
        snippet: msg.snippet,
        body: msg.body.substring(0, 10000),
        category: analysis.category,
        is_important: analysis.isImportant,
        is_processed: false,
        received_at: msg.date.toISOString(),
      });
      imported++;
    }

    console.log('[syncgmail] Done, imported:', imported);
    await bot.sendMessage(chatId, `📧 Synchronizováno ${imported} emailů přes ${useImap ? 'IMAP' : 'Gmail API'}.`);
  } catch (error) {
    console.error('[syncgmail] ERROR:', error);
    await bot.sendMessage(chatId, '❌ Chyba při synchronizaci: ' + (error as Error).message);
  }
}

export async function handleHelp(bot: TelegramBot, chatId: number): Promise<void> {
  const text = `🤖 *Osobní ředitel - Executive AI*

*Příkazy:*
/briefing — Denní briefing
/priority — Top priority projektů
/quickwins — Nejbližší peníze
/deadlines — Termíny (14 dní)
/stagnant — Stagnující projekty
/projects — Seznam projektů
/tasks — Všechny nedokončené úkoly
/risks — Rizika a průšvihy
/emails — Nepřečtené emaily
/syncgmail — Synchronizovat Gmail
/fixtasks — Opravit úkoly (smaže generické, vytvoří skutečné)

*Správa projektů:*
/addproject Název | Cíl | YYYY-MM-DD | výnos | čas | náročnost
/update ID | next_action = ..., status = paused

*Dotazy (piš normálně):*
"Co mám dnes dělat?"
"Jaké jsou priority?"
"Na čem vydělám nejrychleji?"
"Jaké termíny mě čekají?"
"Jaké projekty stagnují?"
"Co mám dokončit tento týden?"`;

  await bot.sendMessage(chatId, text);
}

export async function handleNaturalQuestion(bot: TelegramBot, chatId: number, text: string): Promise<void> {
  await bot.sendChatAction(chatId, 'typing');

  try {
    const projects = await supabaseService.getProjects('active');
    const tasks = await supabaseService.getTasks({ status: 'todo' });

    let events: AppEvent[] = [];
    try {
      events = calendarService.isConfigured()
        ? await calendarService.getUpcomingEvents(7).then(e => e.map(ev => ({
            id: ev.id || '',
            title: ev.summary || '',
            description: ev.description || '',
            start_time: ev.start?.dateTime || ev.start?.date || '',
            end_time: ev.end?.dateTime || ev.end?.date || '',
            type: 'meeting' as const,
            created_at: '',
          })))
        : await supabaseService.getUpcomingEvents(7);
    } catch {
      events = await supabaseService.getUpcomingEvents(7);
    }

    const answer = await aiService.answerQuestion(text, { projects, tasks, events });
    await bot.sendMessage(chatId, answer, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('Question error:', error);
    await bot.sendMessage(chatId, '❌ Chyba při zpracování dotazu.');
  }
}
