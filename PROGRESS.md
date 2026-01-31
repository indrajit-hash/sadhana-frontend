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
- [x] Root layout with Geist fonts + Toaster
- [x] App shell — collapsible sidebar, command palette (Cmd+K), keyboard shortcuts (1=Candidates, 2=JRs)
- [x] Candidates page — server-side Supabase query, data table with search (name/email/skills/city), pipeline stage filter, CSV export, pagination (100 per page)
- [x] Candidate detail page — full profile with Overview/Experience/Notes tabs, technology badges from junction table, contact links, LinkedIn/GitHub/Resume links
- [x] Add Candidate form — all key fields
- [x] JRs list page — search by JR number/position/skills/city, priority badges, tech tags
- [x] JR detail page — requirements, posting status, technologies, JD, tagged candidates table
- [x] New JR form — full requirements, technologies, JD
- [x] Deployed to Vercel production
- [x] Browser-tested all pages with live Supabase data
- [x] Created README.md and PROGRESS.md

### Deployment
- **Vercel project:** `sadhana-frontend` (team: airful-labs)
- **Production URL:** https://sadhana-frontend.vercel.app
- **Env vars:** NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (production + preview)
- **Build:** Clean, all routes generated (4 static, 4 dynamic)

### Routes
```
/                     → Redirect to /candidates
/candidates           → ƒ Server-rendered candidate table (26K total, 100 per page)
/candidates/[id]      → ƒ Server-rendered candidate detail with tech junction
/candidates/new       → ○ Static add-candidate form
/jrs                  → ƒ Server-rendered JR list (655 total, 100 per page)
/jrs/[id]             → ƒ Server-rendered JR detail with tagged candidates
/jrs/new              → ○ Static add-JR form
```

### Key Files
```
src/lib/supabase.ts                           — Supabase client
src/lib/types.ts                              — Types + pipeline stage mapping
src/app/globals.css                           — Dark warm stone theme
src/app/(app)/layout.tsx                      — App shell (sidebar + command palette)
src/components/app-sidebar.tsx                — Collapsible nav sidebar
src/components/command-palette.tsx             — Cmd+K search across candidates & JRs
src/app/(app)/candidates/page.tsx             — Server component: fetch 100 candidates
src/app/(app)/candidates/candidates-client.tsx — Client: search, filter, table, export
src/app/(app)/candidates/[id]/page.tsx        — Server: fetch candidate + technologies
src/app/(app)/candidates/[id]/candidate-detail.tsx — Client: tabs, profile, links
src/app/(app)/candidates/new/page.tsx         — Client: add candidate form
src/app/(app)/jrs/page.tsx                    — Server: fetch 100 JRs
src/app/(app)/jrs/jrs-client.tsx              — Client: search, JR cards
src/app/(app)/jrs/[id]/page.tsx               — Server: fetch JR + tagged candidates
src/app/(app)/jrs/[id]/jr-detail.tsx          — Client: requirements, candidates table
src/app/(app)/jrs/new/page.tsx                — Client: add JR form
```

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

### Previous Sessions Summary
- **Session 1:** Created 28-table Supabase schema, loaded 26K candidates from 93+ CSVs, seeded reference tables
- **Session 2:** Wired old frontend to Supabase, deployed to Vercel, fixed race conditions. Found fundamental UI mismatch — old frontend was a resume analyzer, not a recruitment platform. Decision: build from scratch.

### Known Issues / Future Work
1. **Email column data quality:** Some `technical-heads-us-startups` candidates have company name in `email` field (Apollo.io export artifact). Shows as subtitle under name.
2. **Skills quality:** AI-Screener candidates have BuiltWith web tech detection data (Gmail, Cloudflare DNS) instead of programming skills in `tech_stack`. Needs ETL cleanup.
3. **Sort order:** Default sort is `created_at DESC` which puts recently-loaded AI-Screener/tech-head candidates first. Consider adding sort controls for experience, name, etc.
4. **Candidate tagging:** Currently read-only (shows candidates tagged via `suitable_for_jr` text). Need UI to assign candidates to JRs.
5. **Auth:** No authentication yet. RLS is off. Must add Supabase Auth before sharing externally.
6. **Search:** Currently searches full table via Supabase `.or()` — works for 26K rows but may need full-text search indexes for larger datasets.

### Next Steps (for next session)
1. Add sort controls to candidates table (by experience, name, CTC)
2. Add "Tag to JR" action button on candidate detail page
3. Add Supabase Auth (email/password login)
4. Clean up email/tech_stack data quality issues via ETL
5. Add RLS policies before sharing externally
6. Phase 2: Analytics dashboard, email outreach via Resend
