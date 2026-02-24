# CLAUDE.md

## Project Overview

Sadhana is a recruitment intelligence platform with two faces: a recruiter dashboard (app.airful.work) and a candidate career intelligence portal (hub.airful.work). Next.js 16 App Router + TypeScript + Supabase + shadcn/ui. Deployed on Vercel.

- **Repo:** Airful/sadhana-frontend (private)
- **Recruiter app:** https://app.airful.work (internal dashboard)
- **Candidate portal:** https://hub.airful.work (career intelligence, open signup)
- **Public site:** https://airful.work (marketing, job listings, careers pages)
- **Supabase project:** uswxeoeodqyplxtchghh (ap-south-1)
- **Design doc:** `Sadhana/docs/plans/2026-02-17-candidate-portal-design.md` (outer repo)

## Commands

```bash
npm run dev          # Local dev server (http://localhost:3000)
npm run build        # Production build — run this to verify changes
npm run lint         # ESLint
npm start            # Start production server
npx vercel --prod --yes  # Deploy to production
```

### Supabase CLI

```bash
supabase link --project-ref uswxeoeodqyplxtchghh
supabase db diff -f <name>     # Generate migration from remote diff
supabase db push               # Apply local migrations to remote
supabase migration list        # Check migration sync status
```

## Architecture

### Server/Client Component Split

Every page follows this pattern:
- `page.tsx` — async server component that fetches data from Supabase
- `*-client.tsx` — `"use client"` component that receives data as props and handles interactivity

```
page.tsx (server: fetch data) → candidates-client.tsx (client: search, filter, paginate)
page.tsx (server: fetch candidate) → candidate-detail.tsx (client: tabs, profile)
```

Server components use `export const dynamic = "force-dynamic"` to disable caching.

### Hostname Routing

`src/proxy.ts` routes requests by hostname:
- `app.airful.work` → `(app)/` route group (recruiter dashboard)
- `hub.airful.work` → `(candidate)/` route group (career portal)
- `airful.work` → `(public)/` route group (marketing site)
- `localhost:3000` → all routes accessible, auth checks per route group

### Route Structure

```
src/app/
├── layout.tsx              # Root layout (Geist fonts, Toaster)
├── globals.css             # Dark warm stone theme (oklch palette)
├── page.tsx                # Redirects to /candidates
├── api/
│   ├── chat/career/        # POST: Streaming AI career chat (SSE, auth via cookies)
│   ├── intelligence/
│   │   ├── aggregate/      # GET: Cron — aggregate internal data (tags, salaries, gaps)
│   │   ├── dismiss/        # POST: Dismiss a candidate insight card
│   │   ├── generate/       # POST: LLM personalized insight cards (24h cache)
│   │   ├── scrape-adzuna/  # GET: Cron — Adzuna salary/hiring data (IN/US/GB)
│   │   ├── scrape-ambitionbox/ # GET: Cron — India salary scraper (5 batches, weekly)
│   │   └── scrape-tech-trends/ # GET: Cron — npm downloads + GitHub repos
│   ├── jobs/scrape/        # GET: Cron — 4 external job sources
│   ├── match/
│   │   ├── score/          # POST: Manual AI candidate-JR scoring
│   │   └── auto-score/     # GET: Cron — auto-score unscored candidate-JR pairs (every 5 min)
│   ├── outreach/send/      # POST: Send email via Resend
│   ├── cron/resume-process/ # GET: Cron — background resume extraction + LLM parse (every 10 min)
│   ├── resume/extract/     # POST: PDF/DOCX text extraction (uses shared lib)
│   ├── resume/parse/       # POST: Resume → structured data via LLM
│   └── search/parse/       # POST: NL query → ParsedSearch JSON
├── (public)/
│   └── jobs/
│       ├── page.tsx + jobs-client.tsx           # External jobs listing
│       └── [id]/page.tsx + job-detail.tsx       # External job detail (SEO)
├── (candidate)/
│   └── portal/
│       ├── page.tsx + dashboard-client.tsx      # Career dashboard + intelligence feed
│       ├── profile/page.tsx                     # Self-edit profile + resume upload
│       ├── jobs/page.tsx + jobs-client.tsx       # Job matches (Airful + external, AI scores)
│       ├── applications/page.tsx + applications-client.tsx  # Application tracker + messages
│       └── chat/page.tsx + chat-client.tsx       # AI Career Agent (streaming chat)
└── (app)/
    ├── layout.tsx           # App shell (sidebar + command palette)
    ├── dashboard/
    │   └── page.tsx + dashboard-client.tsx
    ├── candidates/
    │   ├── page.tsx + candidates-client.tsx
    │   ├── [id]/page.tsx + candidate-detail.tsx
    │   └── new/page.tsx
    ├── jrs/
    │   ├── page.tsx + jrs-client.tsx
    │   ├── [id]/page.tsx + jr-detail.tsx
    │   └── new/page.tsx
    ├── analytics/
    │   └── page.tsx + analytics-client.tsx
    ├── outreach/
    │   ├── page.tsx
    │   └── templates/page.tsx
    └── admin/
        ├── layout.tsx       # Inner sidebar (ADMIN_NAV)
        └── cnx-recruiters/  # CRUD for Concentrix recruiter contacts
```

### Key Libraries

```
src/lib/
├── supabase/
│   ├── client.ts      # Browser Supabase client (createClient)
│   ├── server.ts      # Server Supabase client (createClient with cookies)
│   └── admin.ts       # Service-role admin client (createAdminClient) — for cron jobs, bypasses RLS
├── auth-context.tsx   # AuthUser type + useAuth() hook (id, email, displayName, role, organizationId)
├── types.ts           # Candidate, JR, Tech, Comment, AppNotification, CnxRecruiter interfaces
├── search-types.ts    # ParsedSearch interface + JSON schema for NL search
├── ai-match-types.ts  # AIMatchResult, MatchWeights, scoreColor() for AI matching
├── match-scoring.ts   # Shared scoreCandidate() — used by manual scoring + auto-score cron
├── llm-utils.ts       # Shared LLM utilities (extractJson — handles think tags, fences, raw JSON)
├── resume-extract.ts  # Shared resume text extraction (PDF via pdfjs-dist, DOCX via mammoth)
├── activity-log.ts    # logActivity() helper for activity_log table
├── outreach-types.ts      # Email template + communication types
├── external-job-types.ts  # ExternalJob interface, list columns, source labels
└── utils.ts               # cn() — clsx + tailwind-merge

src/components/
├── app-sidebar.tsx       # Recruiter sidebar with nav, user menu, NotificationBell, ThemeToggle
├── candidate-sidebar.tsx # Candidate portal sidebar (Home, Profile, Jobs, Applications, Chat)
├── insight-card.tsx      # InsightCard component + Insight interface (career intelligence cards)
├── command-palette.tsx   # ⌘K command palette
├── activity-timeline.tsx # Polymorphic activity log display
├── comments-section.tsx  # Flat comment thread with @mentions
├── mention-autocomplete.tsx # @mention autocomplete dropdown
├── notification-bell.tsx # Bell icon + popover with notification list (30s polling)
├── inline-edit.tsx       # Click-to-edit fields (text, number, searchable combobox select, date, textarea)
├── outreach-modal.tsx    # Send email dialog with template selection + variable substitution
├── theme-toggle.tsx      # Dark/Light/System toggle
└── ui/                   # shadcn/ui primitives (don't modify directly)
```

## Conventions

### Imports

- Use `@/` path alias for all imports: `@/lib/supabase`, `@/components/ui/button`, `@/lib/types`
- Named exports for reusable components/utilities
- Default exports only for Next.js pages and layouts

### Supabase Queries

- Server-side: `createClient()` from `@/lib/supabase/server` (uses cookies)
- Client-side: `createClient()` from `@/lib/supabase/client` (browser singleton)
- Use `CANDIDATE_COLUMNS` constant for list queries (excludes `resume_text` to avoid large payloads)
- Detail pages use `select("*")` to get all fields including `resume_text`
- Default sort: `updated_at` descending (Date Modified) for both Candidates and JRs. URL omits sort param when using default.
- Pagination via `.range()` with 100 items per page
- Search via `.or()` with ILIKE across multiple columns
- Error handling: destructure `{ data, error, count }`, check for null/error, cast types

### Profiles Table (CRITICAL)

- **Column:** `display_name` (NOT `full_name`) — no `email` column
- Email is only in `auth.users`, not in `profiles`
- For PostgREST joins: use alias `profiles!actor_id(full_name:display_name)` to map to existing interfaces
- For direct queries: `.select("id, display_name")` and map `display_name` → `full_name` in code
- **PostgREST schema cache:** New table FK relationships may not be recognized immediately. Avoid FK join hints on new tables — use plain `.select("*")` and resolve related data with separate queries.

### Team Members Table

- `candidates.sourcer_id` references `team_members.id` (NOT `profiles.id`)
- `team_members` has `first_name`, `last_name`, `is_active` — no `display_name`
- `profiles.team_member_id` is null for all rows — do NOT use it to find team members
- Sourcer dropdown: query `team_members` with `.eq("is_active", true)`, display `first_name + last_name`

### Styling

- Tailwind CSS v4 with custom CSS variables (oklch color space)
- Dark warm stone theme — all custom colors defined in `globals.css`
- Use `cn()` from `@/lib/utils` for conditional class merging
- Icon sizes: `h-3.5 w-3.5` (small), `h-4 w-4` (default)
- Semi-transparent backgrounds for badges/status: `bg-blue-500/15 text-blue-400 border-blue-500/20`
- shadcn/ui components with `variant` and `size` props
- **Radix UI Portal Fix:** Portaled components (Dialog, Select, Popover, DropdownMenu) need explicit backgrounds in `src/app/(app)/dashboard.css` via `[data-slot="X-content"]` selectors — Tailwind v4 CSS variables don't resolve in portals
- **InlineEdit selects use Combobox pattern:** `Popover` + `Command` (cmdk) instead of Radix `Select`. Search input auto-focuses, fuzzy-filters options as you type. Use `CommandItem value={opt.label}` (label, not ID) so cmdk can match against display text.

### File Naming

- Pages: `page.tsx` (Next.js)
- Client components: `*-client.tsx` (e.g., `candidates-client.tsx`)
- Detail components: `*-detail.tsx` (e.g., `candidate-detail.tsx`)
- Shared components: `src/components/` kebab-case
- UI primitives: `src/components/ui/` (shadcn/ui, don't modify directly)

### External HTML Content

- **Job descriptions from external APIs must be sanitized before rendering** — use `sanitize-html` in the server component, pass sanitized string to client via prop
- Whitelist approach: only allow formatting tags (`p`, `br`, `ul/ol/li`, `h1`–`h6`, `strong/b/em/i`, `a`, `div`, `span`, `hr`)
- Links get `target="_blank" rel="noopener noreferrer"` via `transformTags`
- Typography styles in `.job-description` class in `public.css`
- Fall back to `description_plain` with `whitespace-pre-wrap` when no HTML exists

### Error Handling

- Server components: `notFound()` from `next/navigation` for missing data
- Client components: try/catch with graceful fallback (especially NL search → keyword search)
- API routes: return JSON error responses with appropriate status codes
- Supabase errors: check for null data and error objects, fall back to empty arrays

### TypeScript Gotchas

- **JSX.Element not available:** Use `React.ReactNode` for component/element arrays, not `JSX.Element`. Import React explicitly: `import React from "react"`
- **Mention format:** Comments store mentions as `@[Display Name](user_id)` — parsed by `CommentBody` component

### State & Interactivity

- `useCallback` with proper dependency arrays
- Search debouncing via `useRef<NodeJS.Timeout>` with cleanup
- URL filter sync via `useUrlFilters` hook in `src/lib/useUrlFilters.ts` — `replaceState(window.history.state, ...)` + `popstate` listener (NEVER `pushState(null, ...)` — breaks Next.js App Router)
- `staleTimes.dynamic: 30` in `next.config.ts` — restores client-side router cache for back/forward navigation
- Loading states: `Loader2` icon with `animate-spin` class
- Empty states: centered icon + message pattern

### Infinite Scroll Pattern

- Use `IntersectionObserver` with ScrollArea viewport as root
- Store `hasMore`, `page`, `isLoading` in refs to avoid observer recreation
- Only include stable callbacks (not state) in useEffect dependencies
- **Critical:** Add `min-h-0` to `ScrollArea` with `flex-1` — flex items default to `min-height: auto` which prevents scrolling
- Debug tip: If `clientHeight === scrollHeight`, the container isn't scrolling

## Database

### Key Tables

| Table | Rows | Notes |
|---|---|---|
| candidates | 26,094 | 85 columns, main entity |
| candidate_technologies | 58,930 | Junction table (candidate_id, technology_id) |
| job_requisitions | 655 | 46 columns |
| technologies | 383 | Reference table |
| clients | 42 | Reference table |
| demand_status_definitions | 13 | JR status lookup (status_name, sort_order) |
| profiles | ~20 | User profiles (display_name, role, organization_id, team_member_id) |
| activity_log | growing | Polymorphic audit log (entity_type + entity_id) |
| ai_match_results | growing | AI candidate-JR scores, UNIQUE(candidate_id, job_requisition_id) |
| candidate_communications | growing | Email outreach tracking |
| email_templates | ~10 | Reusable email templates with variable placeholders |
| comments | growing | Flat comments on candidates/JRs (entity_type + entity_id) |
| notifications | growing | In-app notifications (recipient-scoped RLS) |
| team_members | ~13 | Internal team (first_name, last_name, is_active). FK target for candidates.sourcer_id |
| saved_candidate_lists | growing | Per-user saved filter snapshots (name, filters JSONB, created_by) |
| cnx_recruiters | ~10 | Concentrix recruiter contacts (name, email, phone, status) |
| external_jobs | ~350 | Scraped job listings from 4 sources. Public-read RLS, service-role write. UNIQUE(source, source_id). Vercel Cron every 6h |
| market_intelligence | growing | Raw scraped market data (salary, demand, trends). Service-role write. Categories: salary_benchmark, hiring_velocity, tech_demand, tech_trend, remote_index, skill_gap, market_pulse |
| candidate_insights | growing | LLM-personalized career insight cards per candidate. Types: demand_trend, skill_gap, salary_benchmark, hiring_velocity, remote_opportunity, profile_tip, tech_trend, market_comparison. 24h cache, dismissible |
| candidate_applications | growing | Job applications submitted through Airful portal |
| candidate_communications | growing | Email outreach tracking + candidate inbox messages |
| **`stripe` schema** | — | Auto-synced via Supabase Stripe Sync Engine (customers, subscriptions, invoices, payments). Read-only mirror of Stripe data. Separate from app tables in `public` schema |

### Important Fields

- `candidates.user_id` — FK to `auth.users.id`, links candidate record to portal login. Auto-populated by `link_candidate_on_signup()` trigger
- `candidates.resume_url` — Supabase Storage public URL. Upload sets `resume_text=NULL` to trigger background cron processing
- `candidates.resume_text` — Extracted text from PDF/DOCX, used in search. Convention: `NULL` = pending extraction (cron picks up), `''` = extraction failed (won't retry), non-empty = success
- `candidates.general_status` — Maps to 7 pipeline stages via `PIPELINE_STAGES` in types.ts
- `candidates.tech_stack` — Comma-separated skills string (searchable via ILIKE)
- `candidates.sourcer_id` — FK to `team_members.id` (NOT `profiles.id`)
- `candidates.suitable_for_jr` — JR number string, triggers auto-scoring cron
- `candidates.suitable_for_client` — Free-text client name (filtered via ILIKE against `clients.name`)

### Supabase Storage

- Bucket: `resumes` (public, anon INSERT/SELECT/DELETE)
- Path format: `{candidate_id}/{timestamp}-{filename}`

## AI Matching

Single-LLM-call candidate-JR matching. Scores candidates on 4 dimensions (tech, experience, location, skills) with configurable weights per JR.

- **Shared logic:** `scoreCandidate()` in `src/lib/match-scoring.ts` — accepts any SupabaseClient (auth or admin)
- **Manual API:** `POST /api/match/score` — takes `{ candidateId, jobRequisitionId, organizationId }`, returns `AIMatchResult`
- **Auto-score cron:** `GET /api/match/auto-score` — runs every 5 min, finds candidates with `suitable_for_jr` set but no `ai_match_results` entry, scores up to 50 per run with 1s delay between LLM calls
- **LLM:** OpenRouter (`google/gemma-3-27b-it`), temperature 0, max_tokens 800, 30s timeout
- **Scoring:** Weighted average of 4 sub-scores using JR's `match_weights` JSONB column
- **Storage:** Upserts into `ai_match_results` on UNIQUE(candidate_id, job_requisition_id)
- **Recruiter UI:** "AI Match" tab on candidate detail, "AI Rankings" tab on JR detail (batch score + ranked table + weights editor)
- **Candidate UI:** Job Matches page shows AI scores with expandable strengths/gaps
- **Activity:** Logs `ai_matched` events to `activity_log`

## Intelligence Engine

Cron-powered data pipeline that collects market data, then generates personalized career insight cards per candidate.

### Data Flow
```
Cron scrapers → market_intelligence table → candidate login → /api/intelligence/generate → LLM → candidate_insights → InsightCard UI
```

### Cron Jobs (vercel.json)
| Path | Schedule | Description |
|---|---|---|
| `/api/intelligence/aggregate` | Daily 6:30 AM UTC | Aggregate internal data (tag frequency, remote %, salary by tag, skill gaps) |
| `/api/intelligence/scrape-adzuna` | Daily 7 AM UTC | Adzuna API: salary histograms + top companies + hiring history (IN/US/GB). **Needs ADZUNA_APP_ID + ADZUNA_APP_KEY** |
| `/api/intelligence/scrape-tech-trends` | Daily 8 AM UTC | npm download counts (20 packages) + GitHub new repos (12 languages) |
| `/api/intelligence/scrape-ambitionbox?batch=N` | Weekly Sun 8 AM UTC (5 batches) | India salary data from AmbitionBox. **Blocked by Vercel IP — needs proxy** |
| `/api/match/auto-score` | Every 5 min | Score unscored candidate-JR pairs |
| `/api/cron/resume-process` | Every 10 min | Background resume text extraction + LLM parse, 5 per run |
| `/api/jobs/scrape` | Daily 6 AM UTC | External job scraper (4 sources) |

### AI Career Agent Chat
- **API:** `POST /api/chat/career` — streaming SSE, authenticated via cookies
- **Context injection:** Candidate profile + market intelligence (20 most recent rows) + top 5 job matches with strengths/gaps
- **LLM:** OpenRouter (Gemma 3 27B), temperature 0.7, max_tokens 1000, streams via SSE
- **UI:** `portal/chat/chat-client.tsx` — message bubbles, markdown rendering (react-markdown), suggested prompts, auto-resize textarea

### RLS Pattern

All custom tables follow the 4-policy org-scoped pattern:
```sql
CREATE POLICY "table_select" ON table FOR SELECT USING (organization_id = get_user_org_id());
CREATE POLICY "table_insert" ON table FOR INSERT WITH CHECK (organization_id = get_user_org_id());
CREATE POLICY "table_update" ON table FOR UPDATE USING (...) WITH CHECK (...);
CREATE POLICY "table_delete" ON table FOR DELETE USING (...);
```

**Variants:**
- `comments` — org-scoped read, author-scoped update/delete (`author_id = auth.uid()`)
- `notifications` — recipient-scoped select/update (`recipient_id = auth.uid()`), org-scoped insert
- Always add `DEFAULT get_user_org_id()` on `organization_id` so client-side inserts work

## NL Search

The candidates search bar supports natural language queries via OpenRouter (Gemma 3 27B).

- Client-side classifier `isNaturalLanguage()` decides whether to call the LLM
- Simple keywords bypass the LLM entirely
- API route `/api/search/parse` returns `ParsedSearch` JSON (filters + freetext_terms + explanation)
- In-memory LRU cache (200 entries, 30min TTL)
- Graceful fallback to keyword search on any error

## Environment Variables

```
# Supabase (synced via Vercel integration)
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY    # For admin client (cron jobs, bypasses RLS)

# LLM — server-side only (NOT prefixed with NEXT_PUBLIC_)
# Used for: NL search, resume parsing, AI matching, insight generation, career chat
LLM_BASE_URL        # https://openrouter.ai/api/v1
LLM_API_KEY          # OpenRouter API key
LLM_MODEL            # google/gemini-2.5-flash

# Resend — server-side only
# Used for: Candidate email outreach
RESEND_API_KEY       # Resend API key (re_...)
RESEND_FROM_EMAIL    # Verified sender email (hello@airful.work)

# Vercel Cron — server-side only
# Used for: All cron endpoint authentication
CRON_SECRET          # Random 32+ char string for cron endpoint auth

# Adzuna API (optional — salary benchmarks)
# Sign up at developer.adzuna.com (free tier, 500 req/day)
ADZUNA_APP_ID        # Adzuna application ID
ADZUNA_APP_KEY       # Adzuna application key

# Stripe — server-side + client-side
# Used for: Career Tools checkout + payment processing
STRIPE_SECRET_KEY                    # sk_live_... or sk_test_...
STRIPE_WEBHOOK_SECRET                # whsec_... (from Stripe webhook endpoint)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY   # pk_live_... or pk_test_...
```

## Common Tasks

### Adding a recruiter page

1. Create `src/app/(app)/<route>/page.tsx` (server component, fetch data)
2. Create `src/app/(app)/<route>/<route>-client.tsx` (client component with `"use client"`)
3. Add to sidebar in `src/components/app-sidebar.tsx`
4. Add to command palette in `src/components/command-palette.tsx`

### Adding a candidate portal page

1. Create `src/app/(candidate)/portal/<route>/page.tsx` (server component, fetch data via `user_id`)
2. Create `src/app/(candidate)/portal/<route>/<route>-client.tsx` (client component)
3. Add to `NAV_ITEMS` in `src/components/candidate-sidebar.tsx`
4. RLS: candidates access own records via `user_id = auth.uid()` or `candidate_id IN (SELECT id FROM candidates WHERE user_id = auth.uid())`

### Adding a new database column

1. Create migration: `supabase migration new <name>`
2. Write SQL in `supabase/migrations/<timestamp>_<name>.sql`
3. Apply: `supabase db push`
4. Update TypeScript interface in `src/lib/types.ts`
5. Update `CANDIDATE_COLUMNS` if the column should appear in list queries
6. Commit migration file — GitHub integration will apply it on push to main

### Modifying the theme

- All colors in `src/app/globals.css` using oklch
- Pipeline stage colors in `STAGE_COLORS` in the client components
- Do not modify `src/components/ui/` files directly — they are shadcn/ui primitives

## Testing

### Playwright Testing (Required)

**After making UI changes, always test with Playwright against the deployed app:**

1. Navigate to `https://app.airful.work` using `mcp__playwright__browser_navigate`
2. Take screenshots of affected areas using `mcp__playwright__browser_take_screenshot`
3. Test interactive elements (dropdowns, toggles, forms) using `mcp__playwright__browser_click`
4. Use `mcp__playwright__browser_snapshot` to inspect accessibility tree for element refs
5. Use `mcp__playwright__browser_evaluate` to inspect DOM dimensions, scroll state, computed styles

**When to test:**
- After modifying any component in `src/components/ui/`
- After changes to detail pages (candidate-detail.tsx, jr-detail.tsx)
- After form changes (new candidate, new JR pages)
- Before marking UI-related tasks as complete

**Note:** Local changes must be deployed to see them on app.airful.work. Test against production to verify the current state, and re-test after deployment to confirm fixes.

### Test Users for Playwright

**Recruiter (admin role):**
```
Email: claude@airful.io
Password: claudetest2024
```
Login → redirects to `/dashboard`. Full access to recruiter features.

**Candidate (candidate role):**
```
Email: testcandidate@gmail.com
Password: TestCandidate2024
```
Login → redirects to `/portal`. Has profile data, tech stack, and market intelligence for testing.

**Usage with playwright-cli:**
```bash
playwright-cli open https://hub.airful.work/login
playwright-cli snapshot   # Find input refs
playwright-cli fill e11 "testcandidate@gmail.com"
playwright-cli fill e14 "TestCandidate2024"
playwright-cli click e17  # Sign in button
```
