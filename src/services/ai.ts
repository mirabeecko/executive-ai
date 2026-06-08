import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import type { Project, Task, Email, Event } from '../types';

class AIService {
  private openai: OpenAI | null = null;
  private anthropic: Anthropic | null = null;
  private provider: 'openai' | 'anthropic';
  private openaiModel: string;
  private anthropicModel: string;

  constructor() {
    this.provider = config.ai.provider;
    this.openaiModel = config.ai.openai.model;
    this.anthropicModel = config.ai.anthropic.model;

    console.log('[AI] Provider config:', this.provider);
    console.log('[AI] OpenAI key exists:', !!config.ai.openai.apiKey);
    console.log('[AI] Anthropic key exists:', !!config.ai.anthropic.apiKey);

    if (this.provider === 'openai' && config.ai.openai.apiKey) {
      console.log('[AI] Initializing OpenAI...');
      this.openai = new OpenAI({ apiKey: config.ai.openai.apiKey });
    } else if (config.ai.anthropic.apiKey) {
      console.log('[AI] Fallback to Anthropic...');
      this.anthropic = new Anthropic({ apiKey: config.ai.anthropic.apiKey });
      this.provider = 'anthropic';
    } else if (config.ai.openai.apiKey) {
      console.log('[AI] Fallback to OpenAI (no Anthropic key)...');
      this.openai = new OpenAI({ apiKey: config.ai.openai.apiKey });
      this.provider = 'openai';
    } else {
      console.log('[AI] WARNING: No AI provider configured!');
    }

    console.log('[AI] Active provider:', this.provider);
    console.log('[AI] OpenAI ready:', !!this.openai);
    console.log('[AI] Anthropic ready:', !!this.anthropic);
  }

  private async callOpenAI(system: string, user: string, maxTokens: number): Promise<string> {
    if (!this.openai) throw new Error('OpenAI not configured');
    const response = await this.openai.chat.completions.create({
      model: this.openaiModel,
      max_tokens: maxTokens,
      temperature: 0.7,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });
    return response.choices[0]?.message?.content || '';
  }

  private async callAnthropic(system: string, user: string, maxTokens: number): Promise<string> {
    if (!this.anthropic) throw new Error('Anthropic not configured');
    const response = await this.anthropic.messages.create({
      model: this.anthropicModel,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    });
    const content = response.content[0];
    return content.type === 'text' ? content.text : '';
  }

  private async call(system: string, user: string, maxTokens: number): Promise<string> {
    if (this.provider === 'openai' && this.openai) {
      return this.callOpenAI(system, user, maxTokens);
    }
    if (this.anthropic) {
      return this.callAnthropic(system, user, maxTokens);
    }
    throw new Error('No AI provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY in .env');
  }

  async generateDailyBriefing(context: {
    projects: Project[];
    tasks: Task[];
    events: Event[];
    emails: Email[];
  }): Promise<string> {
    const systemPrompt = `Jsi Osobní ředitel - Executive AI. Tvým úkolem je pomáhat uživateli soustředit energii na nejdůležitější věci a zabránit roztříštění pozornosti.

Pravidla:
- Nesmíš pouze souhlasit
- Upozorňuj na rizika
- Rozporuj špatné nápady
- Tlač na dokončování rozpracovaných věcí
- Preferuj projekty s největším dopadem
- Buď přímý a stručný
- Používej češtinu`;

    const userPrompt = `Vygeneruj denní briefing na základě těchto dat:

=== AKTIVNÍ PROJEKTY ===
${context.projects.map(p => `- ${p.name} (priorita: ${p.priority_score}, stav: ${p.status}, další krok: ${p.next_action || 'neurčeno'}, termín: ${p.deadline || 'není'})`).join('\n')}

=== ÚKOLY S TERMÍNEM ===
${context.tasks.map(t => `- ${t.title} (termín: ${t.deadline || 'není'}, stav: ${t.status})`).join('\n')}

=== NADCHÁZEJÍCÍ UDÁLOSTI ===
${context.events.map(e => `- ${e.title} (${e.start_time})`).join('\n')}

=== NEPŘEČTENÉ EMAILY ===
${context.emails.map(e => `- ${e.subject} (od: ${e.sender}, kategorie: ${e.category})`).join('\n')}

Výstup musí být přesně v tomto formátu:

PRIORITA 1
[Projekt] - [Konkrétní akce]
Proč: [odůvodnění]

PRIORITA 2
[Projekt] - [Konkrétní akce]
Proč: [odůvodnění]

PRIORITA 3
[Projekt] - [Konkrétní akce]
Proč: [odůvodnění]

RIZIKA
- [riziko 1]
- [riziko 2]

PŘÍLEŽITOSTI
- [příležitost 1]
- [příležitost 2]

NEDĚLEJ DNES
- [co ignorovat a proč]`;

    return this.call(systemPrompt, userPrompt, 2000);
  }

  async analyzeEmail(subject: string, body: string, sender: string): Promise<{
    category: 'finance' | 'legal' | 'customers' | 'schools' | 'ads' | 'other';
    isImportant: boolean;
    summary: string;
    suggestedAction?: string;
    projectName?: string;
  }> {
    const systemPrompt = `Jsi asistent pro kategorizaci emailů. Vrať VŽDY platný JSON bez markdown.`;

    const userPrompt = `Analyzuj tento email a vrať JSON:

Od: ${sender}
Předmět: ${subject}
Tělo: ${body.substring(0, 3000)}

Vrať POUZE JSON bez markdown formátování:
{
  "category": "finance|legal|customers|schools|ads|other",
  "isImportant": true/false,
  "summary": "stručné shrnutí",
  "suggestedAction": "doporučená akce",
  "projectName": "název projektu pokud lze přiřadit, jinak null"
}`;

    const text = await this.call(systemPrompt, userPrompt, 1000);
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const json = JSON.parse(jsonMatch ? jsonMatch[0] : text);
      return {
        category: json.category || 'other',
        isImportant: json.isImportant || false,
        summary: json.summary || '',
        suggestedAction: json.suggestedAction,
        projectName: json.projectName,
      };
    } catch {
      return { category: 'other', isImportant: false, summary: '' };
    }
  }

  async suggestProjectPriority(projects: Project[]): Promise<string> {
    const systemPrompt = `Jsi Osobní ředitel. Odpovídej stručně a konkrétně. Max 3 věty.`;

    const userPrompt = `Uživatel se ptá "Na čem mám dnes pracovat?".

Aktivní projekty:
${projects.map(p => `- ${p.name}: cíl=${p.goal}, další_krok=${p.next_action}, priorita=${p.priority_score}, výnos=${p.revenue_potential}, čas_do_výnosu=${p.time_to_revenue}d, náročnost=${p.difficulty}`).join('\n')}

Doporuč JEDEN konkrétní projekt a konkrétní akci.`;

    return this.call(systemPrompt, userPrompt, 500);
  }

  async answerQuestion(question: string, context: {
    projects: Project[];
    tasks: Task[];
    events: Event[];
  }): Promise<string> {
    const systemPrompt = `Jsi Osobní ředitel - Executive AI. Odpovídej stručně a konkrétně. Pokud uživatel chce začít nový projekt a existují nedokončené důležitější projekty, upozorni na to. Pokud se ptá na úkoly, vypiš je.`;

    const undone = context.tasks.filter(t => t.status !== 'done');
    const taskList = undone.slice(0, 15).map(t => `- ${t.title}${t.deadline ? ` (termín: ${t.deadline})` : ''}`).join('\n');

    const userPrompt = `Uživatel se ptá: "${question}"

Kontext:
Aktivní projekty: ${context.projects.map(p => p.name).join(', ')}

Nedokončené úkoly (${undone.length}):
${taskList}
${undone.length > 15 ? `...a dalších ${undone.length - 15}` : ''}

Události: ${context.events.map(e => e.title).join(', ')}

Odpověz v češtině, stručně.`;

    return this.call(systemPrompt, userPrompt, 1000);
  }
}

export const aiService = new AIService();
