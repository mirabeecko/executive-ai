import { createClient, SupabaseClient } from '@supabase/supabase-js';
import ws from 'ws';
import { config } from '../config';
import type { Project, Task, Contact, Event, Note, Email, DailyBriefing } from '../types';

class SupabaseService {
  private client: SupabaseClient;

  constructor() {
    this.client = createClient(config.supabase.url, config.supabase.serviceKey, {
      realtime: { transport: ws as any },
    });
  }

  // Projects
  async getProjects(status?: string): Promise<Project[]> {
    let query = this.client.from('executive_projects').select('*');
    if (status) query = query.eq('status', status);
    const { data, error } = await query.order('priority_score', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async getProjectById(id: string): Promise<Project | null> {
    const { data, error } = await this.client.from('executive_projects').select('*').eq('id', id).single();
    if (error) return null;
    return data;
  }

  async getProjectByName(name: string): Promise<Project | null> {
    const { data, error } = await this.client.from('executive_projects').select('*').eq('name', name).single();
    if (error) return null;
    return data;
  }

  async createProject(project: Partial<Project>): Promise<Project> {
    const { data, error } = await this.client.from('executive_projects').insert(project).select().single();
    if (error) throw error;
    return data;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    const { data, error } = await this.client.from('executive_projects').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  async getStagnantProjects(days: number = 14): Promise<Project[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const { data, error } = await this.client
      .from('executive_projects')
      .select('*')
      .eq('status', 'active')
      .lt('updated_at', cutoff.toISOString())
      .order('updated_at', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  // Tasks
  async getTasks(filters?: { project_id?: string; status?: string; deadline_before?: string; title?: string }): Promise<Task[]> {
    let query = this.client.from('executive_tasks').select('*');
    if (filters?.project_id) query = query.eq('project_id', filters.project_id);
    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.deadline_before) query = query.lte('deadline', filters.deadline_before);
    if (filters?.title) query = query.eq('title', filters.title);
    const { data, error } = await query.order('priority', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createTask(task: Partial<Task>): Promise<Task> {
    const { data, error } = await this.client.from('executive_tasks').insert(task).select().single();
    if (error) throw error;
    return data;
  }

  async deleteGenericTasks(): Promise<{ error: Error | null }> {
    const { error } = await this.client
      .from('executive_tasks')
      .delete()
      .eq('title', 'Dokončit další krok');
    return { error };
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const { data, error } = await this.client.from('executive_tasks').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  async getTasksWithDeadlines(days: number = 7): Promise<Task[]> {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + days);
    const { data, error } = await this.client
      .from('executive_tasks')
      .select('*, executive_projects(name)')
      .neq('status', 'done')
      .lte('deadline', deadline.toISOString().split('T')[0])
      .order('deadline', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  // Events
  async getUpcomingEvents(days: number = 7): Promise<Event[]> {
    const from = new Date().toISOString();
    const to = new Date();
    to.setDate(to.getDate() + days);
    const { data, error } = await this.client
      .from('executive_events')
      .select('*, executive_projects(name)')
      .gte('start_time', from)
      .lte('start_time', to.toISOString())
      .order('start_time', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async createEvent(event: Partial<Event>): Promise<Event> {
    const { data, error } = await this.client.from('executive_events').insert(event).select().single();
    if (error) throw error;
    return data;
  }

  // Emails
  async getUnprocessedEmails(limit: number = 20): Promise<Email[]> {
    const { data, error } = await this.client
      .from('executive_emails')
      .select('*')
      .eq('is_processed', false)
      .order('received_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  }

  async saveEmail(email: Partial<Email>): Promise<Email> {
    const { data, error } = await this.client.from('executive_emails').insert(email).select().single();
    if (error) throw error;
    return data;
  }

  async markEmailProcessed(id: string, updates?: Partial<Email>): Promise<void> {
    await this.client.from('executive_emails').update({ is_processed: true, ...updates }).eq('id', id);
  }

  // Notes
  async getProjectNotes(projectId: string): Promise<Note[]> {
    const { data, error } = await this.client
      .from('executive_notes')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async createNote(note: Partial<Note>): Promise<Note> {
    const { data, error } = await this.client.from('executive_notes').insert(note).select().single();
    if (error) throw error;
    return data;
  }

  // Daily Briefing
  async getLatestBriefing(): Promise<DailyBriefing | null> {
    const { data, error } = await this.client
      .from('executive_daily_briefings')
      .select('*')
      .order('date', { ascending: false })
      .limit(1)
      .single();
    if (error) return null;
    return data;
  }

  async saveBriefing(briefing: Partial<DailyBriefing>): Promise<DailyBriefing> {
    const { data, error } = await this.client.from('executive_daily_briefings').insert(briefing).select().single();
    if (error) throw error;
    return data;
  }

  // Contacts
  async getContacts(projectId?: string): Promise<Contact[]> {
    let query = this.client.from('executive_contacts').select('*');
    if (projectId) query = query.eq('project_id', projectId);
    const { data, error } = await query.order('name');
    if (error) throw error;
    return data || [];
  }

  async createContact(contact: Partial<Contact>): Promise<Contact> {
    const { data, error } = await this.client.from('executive_contacts').insert(contact).select().single();
    if (error) throw error;
    return data;
  }
}

export const supabaseService = new SupabaseService();
