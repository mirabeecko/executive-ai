# 🤖 Osobní ředitel (Executive AI)

AI agent fungující jako osobní ředitel a projektový manažer. Pomáhá rozhodovat na čem pracovat, co priorizovat a co ignorovat.

## Hlavní schopnosti

- **Denní briefing** — Top 3 priority, rizika, příležitosti, co nedělat
- **Projektový management** — Evidence projektů, cílů, termínů, stavu
- **Finanční prioritizace** — Skóre priority na základě výnosu, času a náročnosti
- **Gmail integrace** — Čtení, kategorizace a upozornění na důležité zprávy
- **Google Calendar** — Sledování schůzek, termínů, kolizí
- **Telegram bot** — Primární rozhraní pro komunikaci

## Hlavní projekty

| Projekt | Popis |
|---------|-------|
| **Komárka** | Školy v přírodě, sportovní soustředění, ubytování, trailpark, půjčovna čtyřkolek, akce |
| **WebDo24** | Prodej webů, marketing, automatizace |
| **SheSkates** | Reklamy, kurzy, kempy |
| **PPC Dashboard** | Google Ads, GA4, reporting |
| **T-Mobile vysílač** | Smluvní agenda, fakturace |
| **TJ Krupka** | Členové, projekty, majetek |
| **Automatizace a AI** | n8n, Supabase, AI workflow |

## Technologie

- **Backend:** Node.js, TypeScript
- **Databáze:** Supabase (PostgreSQL)
- **AI:** Claude API (Anthropic)
- **Integrace:** Google APIs (Gmail, Calendar)
- **Rozhraní:** Telegram Bot

## Instalace

```bash
# 1. Naklonuj repozitář
cd executive-ai

# 2. Nainstaluj závislosti
npm install

# 3. Zkopíruj .env a vyplň
mv .env.example .env

# 4. Nastav Supabase tabulky
# V Supabase SQL editoru spusť soubory z supabase/migrations/

# 5. Spusť bota
npm run dev
```

## Environment variables

```env
TELEGRAM_BOT_TOKEN=xxx
TELEGRAM_ALLOWED_USERNAME=tvuj_telegram_username
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=xxx
ANTHROPIC_API_KEY=xxx
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_REFRESH_TOKEN=xxx
```

## Telegram příkazy

| Příkaz | Popis |
|--------|-------|
| `/briefing` | Denní briefing |
| `/priority` | Top priority projektů |
| `/quickwins` | Nejbližší peníze |
| `/deadlines` | Termíny (14 dní) |
| `/stagnant` | Stagnující projekty |
| `/projects` | Seznam projektů |
| `/risks` | Rizika a průšvihy |
| `/emails` | Nepřečtené emaily |
| `/syncgmail` | Synchronizovat Gmail |
| `/addproject` | Přidat projekt |
| `/update` | Aktualizovat projekt |

## Vzorec priority

```
priority_score = (revenue_potential × 3) / (time_to_revenue × difficulty × 2)
```

Vyšší skóre = vyšší priorita.

## Chování agenta

- **Nejen souhlasí** — upozorňuje na rizika a rozporuje špatné nápady
- **Tlačí na dokončení** — preferuje rozpracované projekty před novými
- **Finanční fokus** — upřednostňuje projekty s nejrychlejším výnosem
- **Ochrana pozornosti** — říká co dělat, ale i co ignorovat
