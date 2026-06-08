-- Seed data: Main projects
INSERT INTO executive_projects (name, description, goal, next_action, deadline, status, revenue_potential, time_to_revenue, difficulty, category) VALUES
('Komárka - Školy v přírodě', 'Organizace škol v přírodě', 'Naplánovat 5 turnusů pro školní rok 2025/26', 'Oslovit 10 nových škol', '2025-09-01', 'active', 8, 90, 6, 'Komárka'),
('Komárka - Sportovní soustředění', 'Sportovní soustředění pro týmy', 'Zaplnit kapacitu na 80%', 'Kontaktovat 5 sportovních klubů', '2025-08-15', 'active', 7, 60, 5, 'Komárka'),
('Komárka - Ubytování', 'Celoroční ubytování', 'Stabilní obsazenost 60%', 'Aktualizovat ceník na sezónu', '2025-06-01', 'active', 6, 30, 4, 'Komárka'),
('Komárka - Trailpark', 'Bike trailpark', 'Otevřít novou sezónu', 'Revidovat tratě po zimě', '2025-04-15', 'active', 5, 14, 3, 'Komárka'),
('Komárka - Půjčovna čtyřkolek', 'Půjčovna ATV', 'Spustit provoz na jaře', 'Servis vozidel', '2025-04-01', 'active', 6, 21, 4, 'Komárka'),
('Komárka - Akce pro veřejnost', 'Veřejné akce a zážitky', 'Naplánovat letní program', 'Vytvořit harmonogram akcí', '2025-05-01', 'active', 7, 45, 5, 'Komárka'),
('WebDo24 - Prodej webů', 'Prodej webových stránek', 'Uzavřít 3 nové zakázky', 'Připravit 2 nabídky', '2025-06-30', 'active', 9, 14, 4, 'WebDo24'),
('WebDo24 - Marketing', 'Marketingové služby', 'Spustit kampaně pro 2 klienty', 'Nastavit retargeting', '2025-05-15', 'active', 8, 21, 5, 'WebDo24'),
('WebDo24 - Automatizace', 'Automatizace procesů', 'Nastavit 3 automatizované workflow', 'Dokončit n8n integraci', '2025-05-30', 'active', 7, 30, 6, 'WebDo24'),
('SheSkates - Reklamy', 'Reklamní kampaně', 'Snížit CPA o 20%', 'Optimalizovat kreativy', '2025-05-01', 'active', 6, 7, 3, 'SheSkates'),
('SheSkates - Kurzy', 'Skate kurzy', 'Naplánovat letní intenzivy', 'Otevřít registrace', '2025-04-20', 'active', 7, 30, 5, 'SheSkates'),
('SheSkates - Kempy', 'Letní kempy', 'Naplnit 3 turnusy', 'Spustit early bird registraci', '2025-03-15', 'active', 8, 60, 6, 'SheSkates'),
('PPC Dashboard', 'Google Ads & GA4 reporting', 'Nasadit dashboard pro 5 klientů', 'Dokončit GA4 connector', '2025-04-30', 'active', 9, 21, 7, 'PPC Dashboard'),
('T-Mobile vysílač', 'Smluvní agenda', 'Dokončit smlouvu na pronájem', 'Poslat právníkovi návrh', '2025-03-30', 'active', 8, 14, 4, 'T-Mobile'),
('TJ Krupka - Členové', 'Správa členů', 'Aktualizovat databázi', 'Poslat výzvu k aktualizaci', '2025-04-15', 'active', 3, 30, 2, 'TJ Krupka'),
('TJ Krupka - Projekty', 'Sportovní projekcy', 'Podat žádost o dotaci', 'Dokončit projektový záměr', '2025-04-01', 'active', 6, 45, 5, 'TJ Krupka'),
('Automatizace a AI', 'n8n, Supabase, AI workflow', 'Nasadit Executive AI', 'Dokončit Telegram bota', '2025-03-20', 'active', 10, 7, 8, 'Automatizace');

-- Update priority scores
UPDATE executive_projects SET priority_score = (revenue_potential * 3.0) / (time_to_revenue * difficulty * 2.0);

-- Seed realistic tasks per project
INSERT INTO executive_tasks (project_id, title, description, status, priority, deadline) VALUES
((SELECT id FROM executive_projects WHERE name = 'Komárka - Školy v přírodě'), 'Oslovit 10 nových škol emailem', '', 'todo', 8, '2025-06-15'),
((SELECT id FROM executive_projects WHERE name = 'Komárka - Sportovní soustředění'), 'Kontaktovat 5 sportovních klubů', '', 'todo', 7, '2025-06-20'),
((SELECT id FROM executive_projects WHERE name = 'Komárka - Ubytování'), 'Aktualizovat ceník na sezónu', '', 'todo', 6, '2025-06-01'),
((SELECT id FROM executive_projects WHERE name = 'Komárka - Trailpark'), 'Revidovat tratě po zimě', '', 'in_progress', 6, '2025-04-15'),
((SELECT id FROM executive_projects WHERE name = 'Komárka - Půjčovna čtyřkolek'), 'Servis vozidel před sezónou', '', 'todo', 5, '2025-04-01'),
((SELECT id FROM executive_projects WHERE name = 'Komárka - Akce pro veřejnost'), 'Vytvořit harmonogram letních akcí', '', 'todo', 7, '2025-05-15'),
((SELECT id FROM executive_projects WHERE name = 'WebDo24 - Prodej webů'), 'Připravit 2 nabídky pro nové klienty', '', 'in_progress', 9, '2025-06-10'),
((SELECT id FROM executive_projects WHERE name = 'WebDo24 - Marketing'), 'Nastavit retargeting kampaně', '', 'todo', 7, '2025-05-20'),
((SELECT id FROM executive_projects WHERE name = 'WebDo24 - Automatizace'), 'Dokončit n8n integraci pro klienta', '', 'blocked', 7, '2025-05-25'),
((SELECT id FROM executive_projects WHERE name = 'SheSkates - Reklamy'), 'Optimalizovat kreativy pro Facebook', '', 'todo', 6, '2025-05-05'),
((SELECT id FROM executive_projects WHERE name = 'SheSkates - Kurzy'), 'Otevřít registrace na letní intenzivy', '', 'todo', 7, '2025-04-25'),
((SELECT id FROM executive_projects WHERE name = 'SheSkates - Kempy'), 'Spustit early bird registraci', '', 'in_progress', 8, '2025-03-20'),
((SELECT id FROM executive_projects WHERE name = 'PPC Dashboard'), 'Dokončit GA4 connector', '', 'in_progress', 9, '2025-04-25'),
((SELECT id FROM executive_projects WHERE name = 'T-Mobile vysílač'), 'Poslat právníkovi návrh smlouvy', '', 'todo', 8, '2025-03-25'),
((SELECT id FROM executive_projects WHERE name = 'TJ Krupka - Členové'), 'Poslat výzvu k aktualizaci údajů', '', 'todo', 3, '2025-04-10'),
((SELECT id FROM executive_projects WHERE name = 'TJ Krupka - Projekty'), 'Dokončit projektový záměr na dotaci', '', 'in_progress', 6, '2025-03-28'),
((SELECT id FROM executive_projects WHERE name = 'Automatizace a AI'), 'Dokončit Telegram bota a nasadit', '', 'in_progress', 10, '2025-03-20');
