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

---

## Session 4 — 2026-01-31

### Context
Adding resume upload with text extraction to make resumes searchable across the platform.

### Decisions Made
- **Text extraction over OCR:** Using `pdf-parse` v2 (PDFParse class) + `mammoth` for text extraction from PDF/DOCX. True OCR for scanned images out of scope (covers 95%+ of resumes).
- **Next.js API route:** First API route in the project (`/api/resume/extract`). Required because pdf-parse needs Node.js (can't run in browser).
- **Same table storage:** `resume_text TEXT` column on `candidates` table (1:1 relationship, no joins for search).
- **Not in CANDIDATE_COLUMNS:** `resume_text` excluded from list queries to avoid fetching large text blobs. Detail page uses `select("*")` so gets it automatically. Search `.or()` filters run server-side regardless of `.select()`.
- **Supabase Storage:** Created `resumes` public bucket with anon INSERT/SELECT/DELETE policies.
- **Non-blocking upload:** Candidate creation succeeds even if resume upload fails.
- **Turbopack compatibility:** Next.js 16 defaults to Turbopack; added `turbopack.resolveAlias` config alongside webpack alias for `canvas: false` (pdf-parse dependency).

### Completed
- [x] Added `resume_text TEXT` column to `candidates` table
- [x] Created `resumes` Supabase Storage bucket with public policies
- [x] Installed `pdf-parse` v2.4.5, `mammoth`, `@types/pdf-parse`
- [x] Created `src/app/api/resume/extract/route.ts` — POST endpoint for PDF/DOCX text extraction
- [x] Added `resume_text` to `Candidate` interface in `types.ts`
- [x] Updated `next.config.ts` with Turbopack + webpack canvas alias
- [x] Modified Add Candidate form with resume upload UI (dashed drop zone, file validation, extraction status, text preview)
- [x] Added `resume_text.ilike` to search in `candidates-client.tsx` and `command-palette.tsx`
- [x] Updated search placeholder text to mention resume search
- [x] Added "Resume" tab to candidate detail page (shows extracted text + download link)
- [x] Build clean, deployed to Vercel production
- [x] Browser-tested: Add Candidate form shows Resume section, candidate detail shows Resume tab

### New Files
```
src/app/api/resume/extract/route.ts  — POST: PDF/DOCX text extraction via pdf-parse/mammoth
```

### Modified Files
```
src/app/(app)/candidates/new/page.tsx         — Resume upload UI + extraction flow
src/app/(app)/candidates/[id]/candidate-detail.tsx — Resume tab added
src/app/(app)/candidates/candidates-client.tsx — resume_text added to search
src/components/command-palette.tsx              — resume_text added to search
src/lib/types.ts                               — resume_text field added to Candidate
next.config.ts                                 — Turbopack resolveAlias + webpack canvas alias
```

### Routes (updated)
```
/                     → Redirect to /candidates
/api/resume/extract   → ƒ POST: Extract text from PDF/DOCX (NEW)
/candidates           → ƒ Server-rendered candidate table
/candidates/[id]      → ƒ Candidate detail with Overview/Experience/Notes/Resume tabs
/candidates/new       → ○ Add candidate form with resume upload
/jrs                  → ƒ JR list
/jrs/[id]             → ƒ JR detail
/jrs/new              → ○ Add JR form
```

### Known Issues / Future Work
1. **Email column data quality:** Some `technical-heads-us-startups` candidates have company name in `email` field (Apollo.io export artifact). Shows as subtitle under name.
2. **Skills quality:** AI-Screener candidates have BuiltWith web tech detection data (Gmail, Cloudflare DNS) instead of programming skills in `tech_stack`. Needs ETL cleanup.
3. **Sort order:** Default sort is `created_at DESC` which puts recently-loaded AI-Screener/tech-head candidates first. Consider adding sort controls for experience, name, etc.
4. **Candidate tagging:** Currently read-only (shows candidates tagged via `suitable_for_jr` text). Need UI to assign candidates to JRs.
5. **Auth:** No authentication yet. RLS is off. Must add Supabase Auth before sharing externally.
6. **Search:** Currently searches full table via Supabase `.or()` — works for 26K rows but may need full-text search indexes for larger datasets.

### Next Steps (for next session)
1. Add resume upload to existing candidate detail page (re-upload capability)
2. Add sort controls to candidates table (by experience, name, CTC)
3. Add "Tag to JR" action button on candidate detail page
4. Add Supabase Auth (email/password login)
5. Clean up email/tech_stack data quality issues via ETL
6. Add RLS policies before sharing externally
7. Consider GIN full-text index on `resume_text` if search performance degrades
8. Phase 2: Analytics dashboard, email outreach via Resend

---

## Session 5 — 2026-01-31

### Context
Adding natural language search for the candidates page and fixing broken resume display. Resumes were migrated from Coda to Supabase Storage.

### Decisions Made
- **NL search via OpenRouter (cloud LLM):** Originally planned for local LM Studio on Mac Mini, switched to OpenRouter (`google/gemma-3-27b-it`) for reliability and Vercel compatibility. Zero local infrastructure dependency.
- **OpenAI SDK with custom baseURL:** Uses `openai` npm package pointed at OpenRouter. Swappable to any OpenAI-compatible provider by changing env vars.
- **Client-side NL classifier:** `isNaturalLanguage(query)` checks for comparison operators, prepositions, conjunctions, or 3+ words. Simple keywords ("React", "John") skip the LLM entirely.
- **Structured output over raw SQL:** LLM returns `ParsedSearch` JSON (filters + freetext_terms + explanation). We build the Supabase query ourselves — no SQL injection risk.
- **In-memory LRU cache:** 200 entries, 30min TTL. Same NL query returns instantly on repeat.
- **Resume display fix:** `resume_url` contained bare filenames from Coda CSV imports (e.g., `JohnDoe.pdf`). Added `isValidUrl()` helper to distinguish URLs from filenames.
- **Resume migration:** Created Python ETL scripts to download ~12K resumes from Coda API, upload to Supabase Storage, and update `resume_url` with public Storage URLs.

### Completed
- [x] Installed `openai` npm package
- [x] Created `src/lib/search-types.ts` — `ParsedSearch` interface + JSON schema
- [x] Created `src/app/api/search/parse/route.ts` — NL query parsing API route with LRU cache, 30s timeout, graceful fallback
- [x] Modified `candidates-client.tsx` — NL classifier, parsed search state, structured Supabase query builder, explanation bar UI with filter badges
- [x] Fixed resume display in `candidate-detail.tsx` — `isValidUrl()` helper for URL vs filename detection
- [x] Created `etl/migrate_resumes.py` — Main resume migration (AF General Staffing: 13,719 Coda rows → 11,993 uploaded)
- [x] Created `etl/migrate_resumes_extra.py` — Additional tables migration (594 uploaded)
- [x] Build clean, deployed to Vercel production
- [x] Committed ETL scripts to `etl/` directory in repo

### Resume Migration Results
| Table | Coda Rows | With Resume | Matched | Uploaded | Failed |
|---|---|---|---|---|---|
| AF General Staffing (Master Pool) | 13,719 | 12,559 | 12,463 | 11,993 | 21 |
| AI Screener (New Candidate DB) | ~3,904 | — | — | ~580 | — |
| AF Candidate Datasets (Master Pool) | ~25 | — | — | ~14 | — |

### New Files
```
src/lib/search-types.ts                    — ParsedSearch type + JSON schema
src/app/api/search/parse/route.ts          — NL search parsing via OpenRouter
etl/migrate_resumes.py                     — Resume migration: Coda → Supabase Storage
etl/migrate_resumes_extra.py               — Resume migration for additional Coda tables
```

### Modified Files
```
src/app/(app)/candidates/candidates-client.tsx  — NL search + explanation bar
src/app/(app)/candidates/[id]/candidate-detail.tsx — isValidUrl() resume display fix
.env.local                                      — Added LLM_BASE_URL, LLM_API_KEY, LLM_MODEL
package.json                                    — Added openai dependency
```

### Environment Variables (added)
```
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=<openrouter-key>
LLM_MODEL=google/gemini-2.5-flash
```

### Routes (updated)
```
/api/search/parse     → ƒ POST: NL query → structured ParsedSearch JSON (NEW)
/api/resume/extract   → ƒ POST: PDF/DOCX text extraction
/candidates           → ƒ Candidate table with NL search + keyword search
/candidates/[id]      → ƒ Candidate detail with fixed resume display
```

---

## Session 6 — 2026-02-01

### Context
Repository housekeeping, Supabase CLI setup, and enabling GitHub + Vercel integrations for the Supabase project.

### Completed
- [x] Transferred `sadhana-frontend` repo from `avikedi` personal account to `Airful` GitHub org
- [x] Updated local git remote to `https://github.com/Airful/sadhana-frontend.git`
- [x] Deleted 4 legacy repos from Airful org (last updated 2020-2021): `email_smtp_python`, `DxRx-Android`, `cv-screen`, `prequery`
- [x] Installed Supabase CLI v2.72.7 via Homebrew
- [x] Ran `supabase init` — created `supabase/config.toml` + directory structure
- [x] Linked project: `supabase link --project-ref uswxeoeodqyplxtchghh`
- [x] Pulled production schema: `supabase db pull` — 1,739-line initial migration (`20260201081035_remote_schema.sql`)
- [x] Committed `supabase/` directory and pushed to GitHub
- [x] Enabled Supabase GitHub Integration (migration tracking from `supabase/` directory on `main` branch)
- [x] Enabled Supabase Vercel Integration (env var sync for Production/Preview/Development, `NEXT_PUBLIC_` prefix)

### Infrastructure Changes
- **GitHub org:** Repo now at `Airful/sadhana-frontend` (private)
- **Supabase GitHub Integration:** Tracks `supabase/migrations/` on `main` branch, auto-applies migrations on push
- **Supabase Vercel Integration:** Syncs Supabase env vars to Vercel project across all environments
- **Supabase CLI:** Local development workflow enabled — `supabase db diff`, `supabase db push`, `supabase migration new`

### New Files
```
supabase/.gitignore                                      — Ignores local Supabase dev files
supabase/config.toml                                     — Supabase CLI project config
supabase/migrations/20260201081035_remote_schema.sql     — Full production schema (1,739 lines)
```

### Git History
```
8a3cc11 Add Supabase CLI config and initial schema migration
f36eef1 Add ETL scripts for Supabase data migration
00bca17 Add NL search, resume display fix, and resume extraction API
34fd38e Update PROGRESS.md with deployment status and known issues
62b1a0a Sadhana frontend — recruitment platform built from scratch
53cbeb0 Initial commit from Create Next App
```

### Known Issues / Future Work
1. **Auth:** Still no authentication — must add Supabase Auth before sharing externally
2. **RLS:** Row-level security policies not yet configured
3. **Resume migration gaps:** 21 failures from main migration (12 download 404s, 9 upload failures including 1 oversized file, 1 non-ASCII filename)
4. **NL search cold start:** First NL query per serverless instance takes ~2-5s (OpenRouter round-trip). Cached queries are instant.
5. **Candidate tagging:** Still read-only — need UI to assign candidates to JRs
6. **Sort controls:** Candidates table still only sorts by `created_at DESC`
7. **Data quality:** Some email/tech_stack fields have Apollo.io artifacts or BuiltWith detection data

### Next Steps
1. Add Supabase Auth (email/password) + RLS policies
2. Add sort controls to candidates table
3. Add "Tag to JR" action from candidate detail
4. Phase 2: Analytics dashboard, email outreach via Resend
5. Consider adding `supabase db diff` to CI for migration validation

---

## Session 7 — 2026-02-03

### Context
UI polish, bug fixes, and UX improvements. Focus on improving visibility of UI elements, typography, and loading more data.

### Completed
- [x] **Toggle visibility fix:** "Ready to Relocate" and "US Work Permit" toggles were invisible in both light/dark modes. Fixed by adding visible border and using contrasting thumb color (`bg-foreground/70` when off, `bg-primary-foreground` when on).
- [x] **Sourcer dropdown fix (BL-005):** Select dropdowns couldn't show "Not set" option because Radix Select requires non-empty value. Fixed by using `__not_set__` sentinel value that maps to `null` on save.
- [x] **Team members populated:** Inserted 13 Airful team members into `team_members` table via Supabase MCP. Updated last names for 4 members (Chandana Uppin, Abdul Hannan, Shehba Abbas, Swati Reddy).
- [x] **Sourcer data migration:** Mapped `sourcing_credit` text field to `sourcer_id` foreign key for 51 existing candidates.
- [x] **Activity log card:** Verified Activity section is live on candidate detail pages.
- [x] **Inter font typography:** Added Inter font via `next/font/google` with CSS variable, OpenType features (`cv11`, `ss01`), antialiased rendering, and `tracking-tight` on headings.
- [x] **Infinite scroll:** Replaced manual "Load more" button with Intersection Observer. Automatically loads next 100 candidates when scrolling near bottom. Fixed by setting observer root to ScrollArea viewport.
- [x] **Playwright testing instructions:** Added testing requirements to CLAUDE.md for UI changes.

### Typography Implementation
```
layout.tsx:   Inter font loaded via next/font/google with --font-inter CSS variable
globals.css:  --font-sans set to var(--font-inter), font-feature-settings for stylistic alternates
              -webkit-font-smoothing: antialiased for crisp rendering
Headings:     Added tracking-tight to page titles for tighter letter spacing
```

### Infinite Scroll Implementation
```
candidates-client.tsx:
- Added loadMoreRef (sentinel div) and scrollAreaRef
- IntersectionObserver watches sentinel with root set to ScrollArea viewport
- 200px rootMargin to start loading before reaching bottom
- Shows loading spinner during fetch
```

### Modified Files
```
src/components/ui/inline-edit.tsx            — Toggle visibility + Select sentinel value
src/app/layout.tsx                           — Inter font loading
src/app/globals.css                          — Font family + features
src/app/(app)/dashboard/dashboard-client.tsx — tracking-tight heading
src/app/(app)/candidates/candidates-client.tsx — Infinite scroll + tracking-tight
src/app/(app)/candidates/[id]/candidate-detail.tsx — tracking-tight
src/app/(app)/candidates/new/page.tsx        — tracking-tight
src/app/(app)/jrs/jrs-client.tsx             — tracking-tight (already had)
src/app/(app)/jrs/[id]/jr-detail.tsx         — tracking-tight
src/app/(app)/jrs/new/page.tsx               — tracking-tight
CLAUDE.md                                    — Playwright testing instructions
BACKLOG.md                                   — BL-005 marked resolved
```

### Database Changes (via Supabase MCP)
```sql
-- 13 team members inserted
INSERT INTO team_members (organization_id, first_name, last_name, work_email, ...)

-- 51 candidates updated with sourcer_id
UPDATE candidates SET sourcer_id = '...' WHERE sourcing_credit ILIKE '%name%'
```

### Git Commits
```
5a7c8dd Add Inter font for improved typography
89eef10 Add infinite scroll to candidates list
90e4ca0 Fix infinite scroll by setting correct root for Intersection Observer
```

### Known Issues Resolved
- **BL-005:** Sourcer dropdown missing values — fixed with sentinel value pattern
- Toggle visibility in light/dark modes — fixed with explicit border and thumb colors

### Next Steps
1. Add Supabase Auth (email/password) + RLS policies
2. Add "Tag to JR" action from candidate detail
3. Add sort controls to candidates table (already partially implemented)
4. Phase 2: Analytics dashboard, email outreach
5. Consider virtualized list for very large result sets (currently loads all into DOM)

---

## Session 8 — 2026-02-03

### Context
Extending filter and sort capabilities on both Candidates and JRs pages. Adding dropdown filters for common filter operations and sorting options.

### Completed
- [x] **JRs page extended filters:** Added 5 new filter dropdowns:
  - Status (13 JR statuses from `demand_status_definitions` lookup table)
  - Priority (P1-P5 with high/low labels)
  - Client (42 clients from `clients` table)
  - Published on Website (All/Published/Not Published)
  - Naukri Post Status (Posted/Not Posted/N/A)
- [x] **JRs page sorting:** Added sort dropdown with Date Created, Priority, Target Closure options
- [x] **JRs page infinite scroll:** Same pattern as candidates - IntersectionObserver with ScrollArea viewport
- [x] **JRs page status display:** Shows status name badge on each JR card using lookup table
- [x] **Candidates page extended filters:** Added 3 new filter dropdowns:
  - Sourcer/Recruiter (13 team members from `profiles` where `is_team_member=true`)
  - CTC Range (min/max LPA inputs)
  - Suitable for JR (text search filter)
- [x] **Clear filters button:** Both pages now show "Clear filters" with count when any filter is active
- [x] **Server-side lookup data:** Both pages fetch lookup data (statuses, clients, sourcers) server-side and pass as props

### Implementation Details

**JRs Filter Architecture:**
```
page.tsx:       Fetches statuses from demand_status_definitions, clients from clients table
jrs-client.tsx: Receives lookup data as props, builds Maps for display lookup
                5 filter states + sort state, all filters combine with AND logic
                Supabase queries use .in() for multi-select, .eq() for single-select
```

**Candidates Filter Architecture:**
```
page.tsx:       Fetches sourcers from profiles where is_team_member=true
candidates-client.tsx: Sourcer dropdown (multi-select)
                       CTC range inputs (gte/lte on current_ctc_lpa)
                       JR Fit text input (ilike on suitable_for_jr)
                       All filters pass through both fetchCandidates and fetchWithFilters
```

### Filter UX Patterns
- Multi-select dropdowns show count badge on trigger button
- CTC filter shows "Min-Max L" badge when active
- Text filters debounce 400ms before querying
- All filters reset page to 0 and clear hasMore state
- "Clear filters" button clears all filters at once

### Modified Files
```
src/app/(app)/jrs/page.tsx              — Fetch statuses + clients for filter dropdowns
src/app/(app)/jrs/jrs-client.tsx        — Full rewrite: filters, sorting, infinite scroll
src/app/(app)/candidates/page.tsx       — Fetch sourcers for filter dropdown
src/app/(app)/candidates/candidates-client.tsx — Added sourcer, CTC, JR fit filters
src/lib/types.ts                        — Added sourcer_id to CANDIDATE_COLUMNS
```

### Database Queries
```
JRs page fetches:
- demand_status_definitions (id, status_name, sort_order) — 13 statuses
- clients (id, name) — 42 clients

Candidates page fetches:
- profiles (id, full_name) where is_team_member=true — 13 sourcers
```

### Known Issues / Future Work
1. **Tech stack filter for candidates:** Currently only CTC/Sourcer/JR filters added. Could add tech stack multi-select.
2. **Filter persistence:** Filters reset on page refresh. Could save to URL params or localStorage.
3. **Combined filter counts:** Total filter count shown but individual breakdowns could be more granular.
4. **JR status colors:** Status badges are plain outline style. Could add color coding by stage.

### Next Steps
1. Add Supabase Auth (email/password) + RLS policies
2. Add "Tag to JR" action from candidate detail
3. Consider adding tech stack multi-select filter for candidates
4. Phase 2: Analytics dashboard, email outreach

---

## Session 8b — 2026-02-03 (Bug Fix)

### Context
Infinite scroll was loading all data on page mount (~6500 candidates immediately) instead of waiting for user scroll.

### Root Cause Analysis
Three separate issues combined to break infinite scroll:

1. **Observer recreation loop** — Having `loading` state in useEffect dependencies caused the IntersectionObserver to be recreated after every fetch completion. Each new observer immediately fired if the sentinel was visible, triggering another load.

2. **Stale page closure** — `loadMore` callback depended on `page` state, causing the useEffect to re-run and create new observers on every pagination. The observer would fire immediately with stale closure values.

3. **CSS flexbox constraint issue** — The ScrollArea had `flex-1` but no `min-h-0`. Flex items default to `min-height: auto`, preventing them from shrinking below content size. This caused the scroll container to expand to full content height (12784px) instead of being constrained to viewport (819px). Without actual overflow, IntersectionObserver couldn't detect scroll position changes.

### Fix Applied
```tsx
// 1. Use refs instead of state in observer callback
const hasMoreRef = useRef(hasMore);
hasMoreRef.current = hasMore;
const pageRef = useRef(page);
pageRef.current = page;

// 2. Remove loading/hasMore/page from useEffect dependencies
useEffect(() => {
  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && hasMoreRef.current && !isLoadingRef.current) {
      loadMore();
    }
  }, { root: scrollContainer, rootMargin: "200px" });
  // ...
}, [loadMore]); // Only loadMore, not loading/hasMore

// 3. Add min-h-0 to ScrollArea
<ScrollArea className="flex-1 min-h-0" ref={scrollAreaRef}>
```

### Verification (Playwright)
```
Initial load: 100 candidates (was 6500)
After scroll 1: 200 candidates
After scroll 2: 300 candidates
Scroll container: 819px viewport, 6516px content (can scroll: true)
```

### Modified Files
```
src/app/(app)/candidates/candidates-client.tsx — refs, min-h-0
src/app/(app)/jrs/jrs-client.tsx — same pattern
```

### Key Learnings
- **Flexbox + scroll:** Always add `min-h-0` (or `overflow: hidden`) to flex containers that need to scroll
- **IntersectionObserver + React:** Use refs for values checked in callbacks to avoid observer recreation
- **Debugging scroll issues:** Check if `clientHeight === scrollHeight` — if equal, there's no scrolling happening

---

## Session 9 — 2026-02-04

### Context
Adding authentication methods and user management for the Sadhana platform. Previously the app had no auth.

### Decisions Made
- **Multiple auth methods:** Email+password, Magic Link (passwordless), Google OAuth
- **GitHub OAuth removed:** Not needed for internal recruitment tool
- **Auto role assignment:** Database trigger assigns `recruiter` role to @airful.io emails, `candidate` to others
- **Existing permissions:** Recruiters already have full CRUD (including delete) via RLS policies

### Completed
- [x] Enhanced login page with:
  - Email + password sign-in
  - Magic Link (passwordless) option
  - Google OAuth sign-in
  - Forgot password flow
- [x] Created new signup page (`/signup`) with:
  - Email + password registration
  - Magic Link signup
  - Google OAuth signup
- [x] Created user management scripts:
  - `scripts/add-user.ts` — Add single user with recruiter role
  - `scripts/set-password.ts` — Set password for existing user
  - `scripts/verify-user.ts` — Verify user profile and role
- [x] Created user `mdsamim@airful.io` with recruiter role and password
- [x] Created `AGENTS.md` — Comprehensive agent guide for AI assistants
- [x] Created `docs/auth-setup.md` — OAuth configuration documentation

### New Files
```
AGENTS.md                              # Agent guide for AI assistants
src/app/signup/page.tsx                # Signup page (server component)
src/app/signup/signup-form.tsx         # Signup form with all methods
src/app/signup/layout.tsx              # Signup page layout
src/app/login/login-form.tsx           # Enhanced login with magic link, forgot password
docs/auth-setup.md                     # Auth configuration documentation
scripts/add-user.ts                    # Add single user script
scripts/set-password.ts                # Set password script
scripts/verify-user.ts                 # Verify user script
```

### Modified Files
```
src/app/login/login-form.tsx           # Added magic link, forgot password, Google OAuth
```

### Auth Flow
```
Login (/login):
  - Email + Password → direct sign-in
  - Magic Link → OTP email with login link
  - Google OAuth → OAuth flow with auto role assignment
  - Forgot Password → Reset link via email

Signup (/signup):
  - Email + Password → email confirmation required
  - Magic Link → instant signup via email link
  - Google OAuth → instant signup with Google profile
```

### Role Assignment
| Email Domain | Auto-Assigned Role | User Type |
|--------------|-------------------|-----------|
| @airful.io | recruiter | internal |
| Other | candidate | candidate |

### Next Steps
1. Add activity log feature (design ready in `docs/plans/`)
2. Build analytics dashboard
3. Add email outreach via Resend
4. Continue Phase 2 features

---

## Session 10 — 2026-02-04 (Bug Fix)

### Context
Fixed duplicate candidate statuses in dropdown and improved status options.

### Completed
- [x] Removed 7 duplicate statuses from PIPELINE_STAGES constant
- [x] Changed general_status and cnx_sourcing_status from text input to select dropdowns
- [x] Added "Sent to Client" to general status options
- [x] Fixed dialog transparency issue in portaled components (added dashboard.css selectors)

### Modified Files
```
src/lib/types.ts                       # Removed duplicate statuses, added "Sent to Client"
src/components/ui/inline-edit.tsx      # Changed to Select component for status fields
src/app/(app)/dashboard.css            # Added portal background fixes for Radix components
```

### Key Learnings
- **Radix UI Portals:** Tailwind v4 CSS variables don't resolve in portals — need explicit background colors in dashboard.css using `[data-slot="X-content"]` selectors
- **Status Deduplication:** Always check for duplicate entries when maintaining lookup tables in code
