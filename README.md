# Sadhana

Recruitment intelligence platform built for internal staffing teams. Starts as Airful's internal tool, evolves into multi-tenant SaaS for recruiting teams and agencies.

## Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **UI:** shadcn/ui + Tailwind CSS v4
- **Database:** Supabase (PostgreSQL 17)
- **Deploy:** Vercel
- **Search:** Natural language search via OpenRouter (Gemma 3 27B)
- **Icons:** Lucide React

## Infrastructure

- **GitHub:** [Airful/sadhana-frontend](https://github.com/Airful/sadhana-frontend) (private)
- **Vercel:** https://sadhana-frontend.vercel.app
- **Supabase project:** `uswxeoeodqyplxtchghh` (ap-south-1)
- **Supabase GitHub Integration:** Auto-applies migrations from `supabase/migrations/` on push to `main`
- **Supabase Vercel Integration:** Syncs env vars to Vercel (Production/Preview/Development)

## Database (Supabase)

- **Tables:** 30 (see `supabase/migrations/` for full schema)
- **Key data:**
  - `candidates` — 26,094 rows, 85 columns
  - `candidate_technologies` — 58,930 junction rows
  - `job_requisitions` — 655 rows, 46 columns
  - `technologies` — 383 rows
  - `clients` — 42 rows
- **Storage:** `resumes` bucket — ~12.5K resume PDFs migrated from Coda

## Features

### Candidate Search
- Keyword search across name, email, skills, city, resume text
- Natural language search: "React devs in Bangalore with 5+ years" — parsed by LLM into structured filters
- Explanation bar shows parsed filters with removable badges
- Pipeline stage filtering (7 grouped stages from 80+ statuses)
- CSV export, pagination (100 per page)

### Candidate Detail
- Full profile with Overview/Experience/Notes/Resume tabs
- Technology badges from junction table
- Contact links (LinkedIn, GitHub, resume download)
- Extracted resume text display

### Job Requisitions
- Search by JR number, position, skills, city
- Priority badges, tech tags
- JR detail with requirements, posting status, tagged candidates

### Resume Management
- Upload PDF/DOCX with automatic text extraction (pdf-parse + mammoth)
- ~12K resumes migrated from Coda to Supabase Storage
- Resume text searchable across candidates

## Design

- **Aesthetic:** "Utilitarian Precision" — dark warm stone theme, data-dense, Linear/Notion inspired
- **Target user:** Internal recruiters using it 8+ hours/day
- **Navigation:** Collapsible sidebar + Cmd+K command palette

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=https://uswxeoeodqyplxtchghh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>

# NL search (server-side only)
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=<openrouter-key>
LLM_MODEL=google/gemini-2.5-flash
```

## Development

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # production build
```

### Supabase CLI

```bash
supabase login
supabase link --project-ref uswxeoeodqyplxtchghh
supabase db diff -f <migration_name>   # generate migration from local changes
supabase db push                        # apply migrations to remote
supabase migration list                 # check migration status
```

## Folder Structure

```
src/
  app/                  # Next.js App Router pages
    (app)/              # Authenticated app layout group
      candidates/       # Candidate search & detail
      jrs/              # Job requisitions
    api/
      resume/extract/   # PDF/DOCX text extraction endpoint
      search/parse/     # NL query parsing endpoint
    layout.tsx          # Root layout
    globals.css         # Theme & global styles
  components/
    ui/                 # shadcn/ui primitives
    app-sidebar.tsx     # Navigation sidebar
    command-palette.tsx # Cmd+K search
  lib/
    supabase.ts         # Supabase client
    types.ts            # TypeScript interfaces matching DB schema
    search-types.ts     # NL search ParsedSearch type + JSON schema
    utils.ts            # Utility functions
supabase/
  config.toml           # Supabase CLI config
  migrations/           # Database migrations (tracked by GitHub integration)
etl/
  migrate_resumes.py       # Resume migration: Coda → Supabase Storage
  migrate_resumes_extra.py # Additional Coda table resume migration
```

## Phase Plan

### Phase 1 (Current): Core Recruitment Workflow
- Search & filter 26K candidates by tech stack, location, experience, status
- Natural language search via cloud LLM
- Tag candidates to specific JRs
- Create new JRs and add new candidates
- Resume upload with text extraction
- Command palette (Cmd+K) for power users

### Phase 2: Analytics & Outreach
- Dashboard with funnel metrics, closure rates, revenue tracking
- Email outreach via Resend from `@airful.work`
- Team performance analytics

### Phase 3: Multi-Tenant SaaS
- Supabase Auth + org-level RLS
- Client-facing portal (limited read-only view)
- Onboarding flow for new organizations
