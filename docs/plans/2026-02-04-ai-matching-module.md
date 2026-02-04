# AI Matching Module - Design & Implementation

**Date:** 2026-02-04
**Status:** Implemented
**Priority:** High

---

## Summary

Single-LLM-call candidate-JR matching system. One API route scores a candidate against a JR, stores the result, and surfaces it in both candidate and JR detail pages. No agents, no RAG, no vector DB, no queues.

---

## What Was Built

### Phase 0: PDF Extraction Fix

**Problem:** `pdf2json` concatenated words (no spacing between text fragments), degrading `resume_text` quality.

**Fix:** Replaced `pdf2json` with `pdfjs-dist` (Mozilla PDF.js for Node). Uses `getDocument()` → iterate pages → `getTextContent()` → reconstruct text with proper spacing using transform positions (X/Y coordinates detect word gaps and line breaks).

**File:** `src/app/api/resume/extract/route.ts`

---

### Phase 1: Database Migration

**File:** `supabase/migrations/20260204200000_ai_match_results.sql`

- `ai_match_results` table with overall_score, tech_score, experience_score, location_score, skills_score, reasoning, strengths[], gaps[]
- UNIQUE constraint on (candidate_id, job_requisition_id) for upsert support
- Composite indexes on (candidate_id, overall_score DESC) and (job_requisition_id, overall_score DESC)
- RLS: 4-policy org-scoped pattern (SELECT/INSERT/UPDATE/DELETE)
- `handle_updated_at` trigger
- Added `match_weights JSONB` column to `job_requisitions` (default: `{"tech": 40, "experience": 25, "location": 15, "skills": 20}`)
- Extended `activity_log` event_type CHECK to include `'ai_matched'`

Applied via Supabase MCP to project `uswxeoeodqyplxtchghh`.

---

### Phase 2: Type Definitions

**New file:** `src/lib/ai-match-types.ts`
- `AIMatchResult` interface (all score fields + joined fields for display)
- `MatchWeights` interface (`tech`, `experience`, `location`, `skills`)
- `DEFAULT_MATCH_WEIGHTS` constant
- `scoreColor()` helper (green ≥80, amber ≥60, red <60)

**New file:** `src/lib/llm-utils.ts`
- `extractJson()` — shared utility extracted from resume parse route
- Handles DeepSeek think tags, markdown code fences, raw JSON

**Modified:** `src/lib/types.ts` — added `match_weights` to `JobRequisition`
**Modified:** `src/lib/activity-log.ts` — added `"ai_matched"` to `EventType`
**Modified:** `src/components/activity-timeline.tsx` — Sparkles icon, indigo color, "AI match scored" label

---

### Phase 3: API Route — `/api/match/score`

**File:** `src/app/api/match/score/route.ts`

POST body: `{ candidateId, jobRequisitionId, organizationId, scoredBy? }`

**Flow:**
1. Fetch candidate (profile + candidate_technologies) and JR data in parallel
2. Build structured LLM prompt with candidate info and JR requirements
3. Call LLM via OpenRouter (`google/gemma-3-27b-it`, temperature 0, max_tokens 800, 30s timeout)
4. Parse JSON response, validate/clamp scores 0-100
5. Compute weighted overall score using JR's `match_weights`
6. Upsert into `ai_match_results` on (candidate_id, job_requisition_id)
7. Log activity (`ai_matched` event)
8. Return `{ success: true, match: AIMatchResult }`

**Scoring dimensions:** tech_score, experience_score, location_score, skills_score
**Qualitative output:** reasoning (2-3 sentences), strengths (max 5), gaps (max 5)

---

### Phase 4: Candidate Detail — "AI Match" Tab

**Modified:** `src/app/(app)/candidates/[id]/page.tsx` + `candidate-detail.tsx`

- 6th tab "AI Match" (after Outreach)
- JR dropdown + "Run Match" button (Sparkles icon)
- Warning when no resume_text and no tech_stack
- Match results cards with:
  - Overall score badge (color-coded)
  - 4 sub-score progress bars
  - Reasoning, strengths (green +), gaps (red −)
  - Re-score button per result

---

### Phase 5: JR Detail — "AI Rankings" Tab

**Modified:** `src/app/(app)/jrs/[id]/page.tsx` + `jr-detail.tsx`

- 3rd tab "AI Rankings" (after Candidates)
- "Score All Tagged Candidates" batch button with progress indicator (1s rate limit)
- Match weights editor (4 number inputs, saves to Supabase on blur, reset to defaults)
- Ranked candidates table sorted by overall_score with expandable details

---

## Architecture Decision: Why Single-Call, Not Multi-Agent

The original plan proposed multi-agent RAG with ChromaDB, embeddings, and 4 specialized agents. This was over-engineered for the use case:

- **No vector store needed** — candidate and JR data is already structured in Supabase. The LLM receives all relevant context in one prompt.
- **No agents needed** — a single structured prompt with clear scoring rules produces reliable JSON output. No need for extractor → evaluator → summarizer chain.
- **No queue needed** — scoring takes <10s per candidate. Batch scoring uses sequential calls with 1s rate limiting, which is fine for the expected volume (~50 candidates per JR batch).
- **Cost efficient** — one LLM call per score instead of 4+ agent calls. Uses the same `google/gemma-3-27b-it` model as resume parsing via OpenRouter.

---

## Files

### New Files (4)
| File | Purpose |
|------|---------|
| `supabase/migrations/20260204200000_ai_match_results.sql` | Match results table + JR weights column |
| `src/lib/ai-match-types.ts` | TypeScript types for AI matching |
| `src/lib/llm-utils.ts` | Shared `extractJson()` utility |
| `src/app/api/match/score/route.ts` | Score API endpoint |

### Modified Files (8)
| File | Change |
|------|--------|
| `src/app/api/resume/extract/route.ts` | Replaced pdf2json with pdfjs-dist |
| `src/app/api/resume/parse/route.ts` | Import extractJson from shared util |
| `src/lib/types.ts` | Added `match_weights` to JobRequisition |
| `src/lib/activity-log.ts` | Added `"ai_matched"` to EventType |
| `src/components/activity-timeline.tsx` | Added ai_matched icon/color/label |
| `src/app/(app)/candidates/[id]/page.tsx` + `candidate-detail.tsx` | AI Match tab |
| `src/app/(app)/jrs/[id]/page.tsx` + `jr-detail.tsx` | AI Rankings tab |

---

## Environment Variables

Uses existing env vars (no new ones needed):
- `LLM_BASE_URL` — `https://openrouter.ai/api/v1`
- `LLM_API_KEY` — OpenRouter API key
- `LLM_MODEL` — `google/gemma-3-27b-it` (shared with resume parsing)
