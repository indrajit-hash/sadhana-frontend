# Sadhana Frontend — Progress Log

## Session 3 — 2026-01-31

### Context
Building new Sadhana frontend from scratch. Previous frontend (`AirfulAcademyFrontend`) was a resume-upload-and-analyze SPA that didn't match the actual database model. Decision made to build a proper recruitment platform.

### Decisions Made
- **Stack:** Next.js 14 (App Router) + TypeScript + shadcn/ui + Tailwind v4
- **Why Next.js over Vite:** Product will evolve into multi-tenant SaaS — needs server components, API routes, middleware for auth/RLS
- **UI style:** "Utilitarian Precision" — dark warm stone theme, data-dense, Linear/Notion inspired
- **Primary user:** Internal Airful recruiters (daily power users)
- **Phase 1 scope:** Candidate search/filter, JR management, tag candidates to JRs, add new candidates/JRs
- **Folder name:** `sadhana-frontend` (inside Sadhana directory)

### Completed
- [x] Scaffolded Next.js project with `create-next-app`
- [x] Installed shadcn/ui (16 components: button, input, table, badge, dialog, command, tooltip, separator, scroll-area, dropdown-menu, select, sheet, tabs, avatar, popover, sonner)
- [x] Installed @supabase/supabase-js, @supabase/ssr, lucide-react
- [x] Created `.env.local` with Supabase credentials
- [x] Created `src/lib/supabase.ts` — Supabase browser client
- [x] Created `src/lib/types.ts` — Full TypeScript interfaces for candidates (26 fields), job_requisitions (21 fields), technologies. Pipeline stage groupings mapping 80+ statuses to 7 UI stages.
- [x] Custom dark theme in `globals.css` — warm stone oklch palette, custom scrollbar, kbd styling
- [x] Created README.md and PROGRESS.md

### In Progress
- [ ] Root layout with Geist fonts + Toaster
- [ ] App shell — sidebar navigation, command palette
- [ ] Candidates page — server-side Supabase query, data table with search/filter
- [ ] Candidate detail page — full profile view
- [ ] JRs list page — with create dialog
- [ ] JR detail page — requirements + tagged candidate pipeline

### Database State (Supabase)
| Table | Rows |
|---|---|
| candidates | 26,094 |
| candidate_technologies | 58,930 |
| job_requisitions | 655 |
| technologies | 383 |
| clients | 42 |
| agencies | 0 (not yet loaded) |
| closures | 0 (not yet loaded) |
| team_members | 0 (not yet loaded) |
| candidate_applications | 0 (not yet loaded) |

### Key Files
- `src/lib/supabase.ts` — Supabase client init
- `src/lib/types.ts` — All TypeScript types + pipeline stage mapping
- `src/app/globals.css` — Custom dark theme
- `.env.local` — Supabase credentials (not committed)

### Previous Sessions Summary
- **Session 1:** Created 28-table Supabase schema, loaded 26K candidates from 93+ CSVs, seeded reference tables
- **Session 2:** Wired old frontend to Supabase, deployed to Vercel, fixed race conditions. Found fundamental UI mismatch — old frontend was a resume analyzer, not a recruitment platform. Decision: build from scratch.

### Vercel
- **Previous project:** `airful-academy-frontend` at airful-academy-frontend.vercel.app (old frontend)
- **New project:** TBD — will create new Vercel project for `sadhana-frontend`

### Next Steps (for next session if needed)
1. Finish building all Phase 1 pages
2. Create new Vercel project and deploy
3. Add Supabase env vars to Vercel
4. Test all pages with live data
