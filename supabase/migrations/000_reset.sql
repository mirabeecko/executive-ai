-- SMAZAT vše existující executive tabulky (pozor, data se ztratí!)
DROP TABLE IF EXISTS executive_daily_briefings CASCADE;
DROP TABLE IF EXISTS executive_emails CASCADE;
DROP TABLE IF EXISTS executive_notes CASCADE;
DROP TABLE IF EXISTS executive_events CASCADE;
DROP TABLE IF EXISTS executive_contacts CASCADE;
DROP TABLE IF EXISTS executive_tasks CASCADE;
DROP TABLE IF EXISTS executive_projects CASCADE;
DROP FUNCTION IF EXISTS executive_update_updated_at_column() CASCADE;
