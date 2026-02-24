# Sadhana — Agent Guide

This document provides essential context for AI agents working on the Sadhana recruitment platform.

---

## Project Overview

**Sadhana** is a recruitment intelligence platform built for Airful's internal staffing team. It manages 26K+ candidates, 650+ job requisitions, and the full recruitment pipeline from sourcing to closure.

- **Phase 1 (Current):** Internal tool for Airful recruiters
- **Phase 2 (Planned):** Analytics dashboard + email outreach
- **Phase 3 (Future):** Multi-tenant SaaS for external recruiting teams

---

## Quick Reference

| | |
|---|---|
| **Repo** | `Airful/sadhana-frontend` (private) |
| **Production** | https://airful.work (alias: https://app.airful.work) |
| **Vercel** | https://sadhana-frontend.vercel.app |
| **Supabase** | `uswxeoeodqyplxtchghh` (ap-south-1) |

### Commands

```bash
npm run dev          # Local dev (http://localhost:3000)
npm run build        # Production build — ALWAYS run before committing
npm run lint         # ESLint
npx vercel --prod    # Deploy to production
```

### Supabase CLI

```bash
supabase link --project-ref uswxeoeodqyplxtchghh
supabase db diff -f <name>     # Generate migration from remote diff
supabase db push               # Apply local migrations to remote
supabase migration list        # Check migration sync status
```

---

## Architecture

### Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **UI:** shadcn/ui + Tailwind CSS v4 + Radix UI
- **Database:** Supabase (PostgreSQL 17)
- **Auth:** Supabase Auth with RBAC
- **Icons:** Lucide React
- **Fonts:** Inter (primary), Geist Mono (code)

### Server/Client Split Pattern

Every page follows this strict pattern:

```
page.tsx (Server Component) → *-client.tsx (Client Component)
     ↓                              ↓
Fetches data from Supabase    Receives data as props
Uses async/await              "use client" directive
No interactivity              Handles search, filters, UI state
```

**Example:**
- `candidates/page.tsx` → fetches 100 candidates server-side
- `candidates/candidates-client.tsx` → handles search, filters, infinite scroll

### Key Directories

```
src/
  app/
    (app)/              # Authenticated app shell (sidebar + command palette)
      candidates/       # Candidate search, detail, add
      jrs/              # Job requisitions
      dashboard/        # Analytics (Phase 2)
    api/                # API routes (resume extract, NL search parse)
    login/              # Auth pages
    signup/
    auth/callback/      # OAuth callback handler
  components/
    ui/                 # shadcn/ui primitives (DON'T MODIFY)
    app-sidebar.tsx     # Navigation
    command-palette.tsx # Cmd+K search
    activity-timeline.tsx # Activity log component
  lib/
    supabase/           # Supabase clients (client.ts, server.ts)
    types.ts            # TypeScript interfaces + PIPELINE_STAGES
    search-types.ts     # NL search types
    utils.ts            # cn() helper
supabase/
  migrations/           # Database migrations (GitHub tracked)
```

---

## Database

### Key Tables

| Table | Rows | Notes |
|-------|------|-------|
| `candidates` | 26K | 85 columns, main entity |
| `candidate_technologies` | 59K | Junction table |
| `job_requisitions` | 655 | 46 columns |
| `technologies` | 383 | Reference table |
| `clients` | 42 | Reference table |
| `profiles` | ~20 | User profiles with RBAC roles |

### RBAC Roles

| Role | Description |
|------|-------------|
| `owner` | Full access, can update any profile |
| `admin` | Full access, can view all org profiles |
| `manager` | Full CRUD on org data |
| `recruiter` | Full CRUD on org data (default for @airful.io) |
| `candidate` | External candidate portal (Phase 3) |

**Auto-assignment:** New users with `@airful.io` email → `recruiter` role. All others → `candidate`.

### Important Fields

- `candidates.general_status` → Maps to 7 pipeline stages via `PIPELINE_STAGES` constant
- `candidates.resume_url` → Supabase Storage public URL
- `candidates.resume_text` → Extracted text for search
- `candidates.sourcer_id` → FK to profiles (team members)

### Query Patterns

```typescript
// List queries — use CANDIDATE_COLUMNS (excludes resume_text)
const { data } = await supabase
  .from("candidates")
  .select(CANDIDATE_COLUMNS, { count: "exact" })
  .range(0, 99);

// Detail queries — use "*" to get all fields
const { data } = await supabase
  .from("candidates")
  .select("*")
  .eq("id", id)
  .single();

// Search — use .or() with ILIKE
.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,tech_stack.ilike.%${q}%`);
```

---

## Coding Conventions

### Imports

- Always use `@/` path alias: `@/lib/supabase`, `@/components/ui/button`
- Named exports for reusable components
- Default exports only for Next.js pages/layouts

### Styling

- Use `cn()` from `@/lib/utils` for conditional classes
- Tailwind v4 with oklch color variables in `globals.css`
- Dark warm stone theme — all colors defined as CSS variables
- Icon sizes: `h-3.5 w-3.5` (small), `h-4 w-4` (default)
- Badge pattern: `bg-blue-500/15 text-blue-400 border-blue-500/20`

**Critical:** Portaled components (Dialog, Select, Popover) need explicit backgrounds in `src/app/(app)/dashboard.css` via `[data-slot="X-content"]` selectors — Tailwind v4 CSS variables don't resolve in portals.

### TypeScript

- Strict mode enabled
- Types in `src/lib/types.ts` must match database schema
- Update `CANDIDATE_COLUMNS` when adding list-view columns
- Use `as const` for constant arrays (PIPELINE_STAGES)

### File Naming

- Pages: `page.tsx` (Next.js convention)
- Client components: `*-client.tsx`
- Detail components: `*-detail.tsx`
- Shared components: kebab-case in `src/components/`

---

## Common Tasks

### Adding a New Page

1. Create `src/app/(app)/<route>/page.tsx` (server component)
2. Create `src/app/(app)/<route>/<route>-client.tsx` (client component)
3. Add to sidebar: `src/components/app-sidebar.tsx`
4. Add to command palette: `src/components/command-palette.tsx`
5. Run `npm run build` to verify

### Adding a Database Column

1. Create migration: `supabase migration new <descriptive_name>`
2. Write SQL in `supabase/migrations/<timestamp>_<name>.sql`
3. Apply: `supabase db push`
4. Update TypeScript interface in `src/lib/types.ts`
5. Update `CANDIDATE_COLUMNS` if needed for list queries
6. Commit migration file — GitHub integration applies on push

### Modifying UI Components

1. Check if component is in `src/components/ui/` (shadcn primitives)
2. If yes, DON'T modify — create wrapper in `src/components/` instead
3. If no, modify directly
4. **Always test with Playwright** after UI changes (see Testing section)

### Adding a New API Route

1. Create `src/app/api/<route>/route.ts`
2. Export `async function POST(request: Request)` (or GET, etc.)
3. Use `await request.json()` to parse body
4. Return `NextResponse.json({ data })` or `NextResponse.json({ error }, { status: 500 })`
5. Server-side env vars (no `NEXT_PUBLIC_` prefix) are available

---

## Testing

### Required: Playwright Testing

**After ANY UI change, test with Playwright:**

```typescript
// Navigate to production
await mcp__playwright__browser_navigate({ url: "https://app.airful.work" });

// Take screenshots of affected areas
await mcp__playwright__browser_take_screenshot({ filename: "candidates-page.png" });

// Test interactive elements
await mcp__playwright__browser_click({ element: "Add filter button", ref: "e123" });

// Inspect accessibility tree
await mcp__playwright__browser_snapshot();

// Check DOM/computed styles
await mcp__playwright__browser_evaluate({ function: "() => document.body.scrollHeight" });
```

**When to test:**
- After modifying `src/components/ui/*`
- After detail page changes
- After form changes
- Before marking UI tasks complete

### Test User

```
Email: claude@airful.io
Password: claudetest2024
```

Use for local testing at `http://localhost:3000/login`.

---

## Known Patterns & Gotchas

### Infinite Scroll

```typescript
// Use refs, not state, in IntersectionObserver callback
const hasMoreRef = useRef(hasMore);
hasMoreRef.current = hasMore;

// Critical: Add min-h-0 to ScrollArea with flex-1
<ScrollArea className="flex-1 min-h-0" ref={scrollAreaRef}>
```

**Debug:** If `clientHeight === scrollHeight`, the container isn't scrolling.

### Select Component "Not Set"

Radix Select requires non-empty values. Use sentinel pattern:

```typescript
const SENTINEL_NOT_SET = "__not_set__";

// In select
<SelectItem value={SENTINEL_NOT_SET}>Not set</SelectItem>

// On save
const valueToSave = value === SENTINEL_NOT_SET ? null : value;
```

### Resume URL Validation

`resume_url` may contain bare filenames (legacy from Coda). Always validate:

```typescript
function isValidUrl(string: string): boolean {
  try { new URL(string); return true; } catch { return false; }
}
```

### NL Search Classifier

Don't call LLM for simple keywords:

```typescript
function isNaturalLanguage(query: string): boolean {
  const hasOperators = /[<>]=?|between|more than|less than/i.test(query);
  const hasPrepositions = /\b(in|at|with|from|for|having)\b/i.test(query);
  const wordCount = query.trim().split(/\s+/).length;
  return hasOperators || hasPrepositions || wordCount >= 3;
}
```

---

## Environment Variables

### Public (Browser)

```env
NEXT_PUBLIC_SUPABASE_URL=https://uswxeoeodqyplxtchghh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

### Server-Only

```env
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=<openrouter-key>
LLM_MODEL=google/gemini-2.5-flash
```

**Note:** Vercel integration syncs Supabase env vars automatically.

---

## Future Work (Backlog)

### Phase 2: Analytics & Outreach

- [ ] Activity log implementation (design in `docs/plans/`)
- [ ] Dashboard with funnel metrics
- [ ] Email outreach via Resend
- [ ] Team performance analytics

### Phase 3: Multi-Tenant SaaS

- [ ] Client-facing portal (read-only)
- [ ] Organization onboarding flow
- [ ] Subscription/billing integration

### Technical Debt

- [ ] Virtualized list for very large result sets
- [ ] Filter persistence (URL params or localStorage)
- [ ] GIN full-text index on `resume_text` if search degrades
- [ ] Data quality cleanup (email/tech_stack artifacts)

---

## Resources

- **Progress Log:** `PROGRESS.md` — Detailed session notes
- **Backlog:** `BACKLOG.md` — Bugs and feature requests
- **Auth Setup:** `docs/auth-setup.md` — OAuth configuration
- **Activity Log Design:** `docs/plans/2026-02-03-activity-log-design.md`
- **Schema Plan:** `etl/schema-plan.md` — Original database design

---

## Deployment Checklist

Before pushing to production:

- [ ] `npm run build` passes without errors
- [ ] No TypeScript errors
- [ ] Database migrations applied (if any)
- [ ] UI changes tested with Playwright
- [ ] Environment variables set in Vercel (if new ones added)
- [ ] Update `PROGRESS.md` with session notes
- [ ] Update `BACKLOG.md` if bugs/features resolved
