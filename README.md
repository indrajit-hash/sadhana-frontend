# Sadhana

Recruitment intelligence platform built for internal staffing teams. Starts as Airful's internal tool, evolves into multi-tenant SaaS for recruiting teams and agencies.

## Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **UI:** shadcn/ui + Tailwind CSS v4
- **Database:** Supabase (PostgreSQL 17)
- **Deploy:** Vercel
- **Icons:** Lucide React

## Database (Supabase)

- **Project ID:** `uswxeoeodqyplxtchghh`
- **Region:** ap-south-1
- **Tables:** 30 (see `../supabase-etl/schema-plan.md` for full schema)
- **Key data:**
  - `candidates` — 26,094 rows, 85 columns
  - `candidate_technologies` — 58,930 junction rows
  - `job_requisitions` — 655 rows, 46 columns
  - `technologies` — 383 rows
  - `clients` — 42 rows

## Design

- **Aesthetic:** "Utilitarian Precision" — dark warm stone theme, data-dense, Linear/Notion inspired
- **Target user:** Internal recruiters using it 8+ hours/day
- **Core pages:**
  - `/candidates` — Main candidate search & table (homepage)
  - `/candidates/[id]` — Candidate profile detail
  - `/jrs` — Job requisitions list + create
  - `/jrs/[id]` — JR detail with candidate pipeline

## Phase Plan

### Phase 1 (Current): Core Recruitment Workflow
- Search & filter 26K candidates by tech stack, location, experience, status
- Tag candidates to specific JRs
- Create new JRs and add new candidates
- Command palette (Cmd+K) for power users

### Phase 2: Analytics & Outreach
- Dashboard with funnel metrics, closure rates, revenue tracking
- Email outreach via Resend from `@airful.work`
- Team performance analytics

### Phase 3: Multi-Tenant SaaS
- Supabase Auth + org-level RLS
- Client-facing portal (limited read-only view)
- Onboarding flow for new organizations

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=https://uswxeoeodqyplxtchghh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

## Development

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # production build
```

## Folder Structure

```
src/
  app/                  # Next.js App Router pages
    (app)/              # Authenticated app layout group
      candidates/       # Candidate search & detail
      jrs/              # Job requisitions
    layout.tsx          # Root layout
    globals.css         # Theme & global styles
  components/
    ui/                 # shadcn/ui primitives
    app-sidebar.tsx     # Navigation sidebar
    command-palette.tsx # Cmd+K search
  lib/
    supabase.ts         # Supabase client
    types.ts            # TypeScript interfaces matching DB schema
    utils.ts            # Utility functions
```
