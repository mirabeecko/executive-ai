-- Projects table
CREATE TABLE IF NOT EXISTS executive_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  goal TEXT,
  next_action TEXT,
  deadline DATE,
  priority INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'archived')),
  revenue_potential INTEGER DEFAULT 0,
  time_to_revenue INTEGER DEFAULT 0,
  difficulty INTEGER DEFAULT 5,
  priority_score NUMERIC DEFAULT 0,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tasks table
CREATE TABLE IF NOT EXISTS executive_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES executive_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'blocked', 'done')),
  priority INTEGER DEFAULT 0,
  deadline DATE,
  assigned_to TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Contacts table
CREATE TABLE IF NOT EXISTS executive_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT,
  role TEXT,
  category TEXT,
  notes TEXT,
  project_id UUID REFERENCES executive_projects(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Events table
CREATE TABLE IF NOT EXISTS executive_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  project_id UUID REFERENCES executive_projects(id) ON DELETE SET NULL,
  google_event_id TEXT,
  location TEXT,
  type TEXT DEFAULT 'meeting' CHECK (type IN ('meeting', 'deadline', 'reminder', 'booking')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Notes table
CREATE TABLE IF NOT EXISTS executive_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES executive_projects(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'general' CHECK (type IN ('general', 'decision', 'risk', 'idea')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Emails table
CREATE TABLE IF NOT EXISTS executive_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gmail_id TEXT UNIQUE NOT NULL,
  thread_id TEXT,
  sender TEXT,
  recipient TEXT,
  subject TEXT,
  snippet TEXT,
  body TEXT,
  category TEXT DEFAULT 'other' CHECK (category IN ('finance', 'legal', 'customers', 'schools', 'ads', 'other')),
  project_id UUID REFERENCES executive_projects(id) ON DELETE SET NULL,
  is_important BOOLEAN DEFAULT false,
  is_processed BOOLEAN DEFAULT false,
  received_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Daily briefings table
CREATE TABLE IF NOT EXISTS executive_daily_briefings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL UNIQUE,
  priorities JSONB,
  risks JSONB,
  opportunities JSONB,
  ignore_list JSONB,
  raw_output TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Function to update updated_at (prefix executive_ to avoid conflicts)
CREATE OR REPLACE FUNCTION executive_update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON executive_projects
  FOR EACH ROW EXECUTE FUNCTION executive_update_updated_at_column();
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON executive_tasks
  FOR EACH ROW EXECUTE FUNCTION executive_update_updated_at_column();
CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON executive_contacts
  FOR EACH ROW EXECUTE FUNCTION executive_update_updated_at_column();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_exec_projects_status ON executive_projects(status);
CREATE INDEX IF NOT EXISTS idx_exec_projects_priority_score ON executive_projects(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_exec_tasks_status ON executive_tasks(status);
CREATE INDEX IF NOT EXISTS idx_exec_tasks_deadline ON executive_tasks(deadline);
CREATE INDEX IF NOT EXISTS idx_exec_events_start_time ON executive_events(start_time);
CREATE INDEX IF NOT EXISTS idx_exec_emails_category ON executive_emails(category);
CREATE INDEX IF NOT EXISTS idx_exec_emails_processed ON executive_emails(is_processed);

-- Enable RLS
ALTER TABLE executive_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE executive_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE executive_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE executive_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE executive_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE executive_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE executive_daily_briefings ENABLE ROW LEVEL SECURITY;

-- Service role bypass (for server-side usage)
CREATE POLICY service_all ON executive_projects FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY service_all ON executive_tasks FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY service_all ON executive_contacts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY service_all ON executive_events FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY service_all ON executive_notes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY service_all ON executive_emails FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY service_all ON executive_daily_briefings FOR ALL USING (true) WITH CHECK (true);
