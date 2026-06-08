export interface Project {
  id: string;
  name: string;
  description?: string;
  goal?: string;
  next_action?: string;
  deadline?: string;
  priority: number;
  status: 'active' | 'paused' | 'completed' | 'archived';
  revenue_potential: number;
  time_to_revenue: number;
  difficulty: number;
  priority_score: number;
  category?: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  project_id?: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'blocked' | 'done';
  priority: number;
  deadline?: string;
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  role?: string;
  category?: string;
  notes?: string;
  project_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time?: string;
  project_id?: string;
  google_event_id?: string;
  location?: string;
  type: 'meeting' | 'deadline' | 'reminder' | 'booking';
  created_at: string;
}

export interface Note {
  id: string;
  project_id?: string;
  content: string;
  type: 'general' | 'decision' | 'risk' | 'idea';
  created_at: string;
}

export interface Email {
  id: string;
  gmail_id: string;
  thread_id?: string;
  sender?: string;
  recipient?: string;
  subject?: string;
  snippet?: string;
  body?: string;
  category: 'finance' | 'legal' | 'customers' | 'schools' | 'ads' | 'other';
  project_id?: string;
  is_important: boolean;
  is_processed: boolean;
  received_at?: string;
  created_at: string;
}

export interface DailyBriefing {
  id: string;
  date: string;
  priorities: BriefingPriority[];
  risks: string[];
  opportunities: string[];
  ignore_list: string[];
  raw_output?: string;
  sent_at?: string;
  created_at: string;
}

export interface BriefingPriority {
  rank: number;
  project_id?: string;
  project_name?: string;
  action: string;
  reason: string;
}

export interface PriorityInput {
  revenue_potential: number;
  time_to_revenue: number;
  difficulty: number;
}

export interface CalendarEventInput {
  title: string;
  description?: string;
  startTime: Date;
  endTime?: Date;
  location?: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  sender: string;
  recipient: string;
  subject: string;
  snippet: string;
  body: string;
  date: Date;
}
