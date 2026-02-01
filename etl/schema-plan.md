# Plan: Candidate Database on Supabase

## Goal
Centralize 93+ CSV files (~20K+ unique candidates, job requisitions, clients, agencies, closures) from the AF-Staffing and AF-Candidate-Datasets Coda exports into a normalized PostgreSQL database on Supabase. Enable natural language querying via Claude Code now, and support a future SaaS product for recruiters/agencies with analytics dashboards.

## Target
- **Supabase project:** Airful Academy (`uswxeoeodqyplxtchghh`, ap-south-1)
- **Database:** PostgreSQL 17

---

## Schema: 28 Tables in 6 Groups

### Group 1: Multi-Tenancy (2 tables)
| Table | Purpose | Source |
|---|---|---|
| `organizations` | Multi-tenant root | Implicit (Airful = org #1) |
| `team_members` | Internal recruiters/sourcers | `master/af-master-team-member-roster.csv` |

### Group 2: Reference/Lookup (10 tables)
| Table | Purpose | Source |
|---|---|---|
| `technologies` | 583 tech skills (React, AWS, etc.) | `master/af-master-technologies-list.csv` |
| `skills` | Non-tech skills (BPO, GDS, etc.) | `master/af-global-list-of-skills.csv` |
| `countries` | Country + phone codes | `master/af-master-countries-list.csv` |
| `cities` | Cities with country FK | `config/list-of-cities.csv` |
| `designations` | Job title taxonomy | `config/list-of-designations.csv` |
| `position_names` | Staffing position names | `config/position-names.csv` |
| `candidate_status_definitions` | ~30 pipeline statuses | `config/candidate-statuses.csv` |
| `demand_status_definitions` | 13 JR statuses | `config/demand-statuses.csv` |
| `employment_types` | Offshore/Remote/Hybrid/Onsite | `config/employment-type.csv` |
| `compensation_modalities` | CTC/Hourly/Equity etc. | `config/compensation-modalities.csv` |

### Group 3: Clients & Agencies (5 tables)
| Table | Purpose | Source |
|---|---|---|
| `clients` | Staffing clients (Concentrix, GeekTrust, etc.) | `config/staffing-clientele.csv` |
| `end_user_clients` | Actual employers (IDFC, Tesco, etc.) | `config/end-user-client.csv` |
| `agencies` | Partner agencies | `master/af-staffing-master-agencies-table.csv` |
| `agency_technologies` | Agency tech capabilities (junction) | Parsed from agencies CSV |
| `client_recruiters` | Client-side POCs | `team/list-of-*-recruiters.csv` |

### Group 4: Job Requisitions / Demand (3 tables)
| Table | Purpose | Source |
|---|---|---|
| `job_requisitions` | JR numbers, requirements, comp range, posting status, revenue | `master/af-master-demand-tracker.csv` + client-specific trackers |
| `jr_sourcers` | Team members assigned to JRs (junction) | Parsed from demand tracker |
| `jr_required_technologies` | Mandatory/optional tech per JR (junction) | Parsed from demand tracker |

### Group 5: Candidates (5 tables)
| Table | Purpose | Source |
|---|---|---|
| `candidates` | Core candidate profiles (~70 columns) | `AF-Staffing/master/af-master-candidate-pool.csv` (13,706 rows) + `AF-Candidate-Datasets/tech-pools/` (6,610+ new candidates from global devs & tech pools, deduplicated on email) |
| `candidate_technologies` | Per-candidate tech skills (junction) | Parsed from ~100 boolean columns in master CSV + tech_stack text fields in tech-pool CSVs |
| `candidate_skills` | Non-tech skills (junction) | Parsed from skills column |
| `candidate_applications` | Candidate-to-JR assignments with per-JR status | Derived from "Suitable for JR" + client pools |
| `candidate_status_history` | Audit trail for pipeline analytics | New — not in source data |

### Group 6: Closures, Sourcing & Ops (3 tables)
| Table | Purpose | Source |
|---|---|---|
| `closures` | Outcomes with revenue tracking | `closures/af-staffing-master-candidate-closures.csv` |
| `sourcing_platforms` | Naukri, LinkedIn, FoundIt etc. | `sourcing/sourcing-platforms.csv` |
| `sourcing_channels` | FB groups, LinkedIn channels | `sourcing/fb-groups.csv`, `sourcing/linkedin-sourcing-channels.csv` |

---

## Key Design Decisions

1. **Tech skills as junction table** — The ~100 boolean columns (React, Angular, Node, Python, etc.) become rows in `candidate_technologies`. Enables queries like "find candidates with React AND Node AND 5+ years".

2. **`candidate_applications` separates candidate from JR assignment** — A candidate can be assigned to multiple JRs. Each assignment tracks its own status, interview score, and feedback. This is essential for pipeline analytics.

3. **`candidate_status_history` for conversion analytics** — Tracks every status change over time. Enables funnel metrics (sourced → interviewed → offered → hired) and time-in-stage analysis.

4. **Denormalized `tech_stack` TEXT kept on candidates** — Enables fast GIN full-text search for approximate matching alongside the normalized junction table for exact matching.

5. **Reference tables instead of PG ENUMs** — Status lists change frequently as new clients onboard. Reference tables allow runtime changes without schema migrations.

6. **`organization_id` on all data tables** — RLS-ready for multi-tenant SaaS.

7. **Vendor-specific columns (cnx_*) on candidates** — Concentrix fields are common enough to warrant direct columns. Future SaaS would use configurable custom fields in JSONB.

---

## Migration Order

```
Phase 1: Foundation tables (no FKs)
  organizations, technologies, skills, countries, designations,
  position_names, candidate_status_definitions, demand_status_definitions,
  employment_types, compensation_modalities

Phase 2: Org-dependent lookups
  team_members, candidate_sources, clients, sourcing_platforms, sourcing_channels

Phase 3: Client-dependent entities
  end_user_clients, client_recruiters, agencies, agency_technologies, cities

Phase 4: Job Requisitions
  job_requisitions, jr_sourcers, jr_required_technologies

Phase 5: Candidates
  candidates, candidate_technologies, candidate_skills,
  candidate_applications, candidate_status_history

Phase 6: Closures
  closures
```

---

## Implementation Steps

### Step 1: Create all tables via SQL migrations
Run DDL statements in migration order on the Airful Academy Supabase project using `execute_sql`.

### Step 2: Create indexes
Add search-optimized indexes:
- Composite index on `candidates(organization_id, general_status, years_experience, city_of_residence)`
- GIN full-text on `candidates.tech_stack` and `candidates.full_name`
- Junction table indexes on `candidate_technologies`
- Pipeline indexes on `candidate_applications(status, created_at)`

### Step 3: Seed reference tables
Load config CSVs: technologies (583 rows), skills, countries, cities, designations, position names, candidate statuses, demand statuses, employment types, compensation modalities.

### Step 4: Load clients & agencies
Parse and insert from staffing-clientele.csv, end-user-client.csv, agencies CSV.

### Step 5: Load job requisitions
Parse master demand tracker (62 columns) → `job_requisitions` + junction tables.

### Step 6: Load candidates from master pool
Parse the 13,706-row AF-Staffing master candidate pool:
- Map ~70 direct columns to `candidates`
- Parse ~100 boolean tech columns → `candidate_technologies` junction rows
- Parse "Suitable for JR" → `candidate_applications`

### Step 7: Load candidates from AF-Candidate-Datasets tech-pools
Import additional candidates from `AF-Candidate-Datasets/tech-pools/`, deduplicated on email:
- **all-global-devs.csv** — 13,375 rows (6,610 NEW candidates not in master, only 35 overlap by email)
- **react-devs.csv** — 7,519 rows
- **full-stack-developers.csv**, **java-big-data.csv**, **back-end-developer.csv** — 590 each
- **bangalore-based-bpo-employees.csv** — 1,031 rows
- **technical-heads-us-startups.csv** — 406 rows (50 cols, Apollo.io enriched)
- Plus 16 smaller tech-specific pools
- For existing candidates (by email): merge/update tech_stack and technologies
- For new candidates: insert with available fields, tag source as the CSV filename
- Parse `Tech Stack` comma-separated field → `candidate_technologies` junction rows

### Step 8: Load closures
Parse closures CSV → `closures` table with FK linkage.

### Step 9: Verify with sample queries
Test natural language → SQL queries:
- "Find 5 senior React devs in Bangalore with 5+ years"
- "How many candidates are in interview stage for Concentrix?"
- "What's our revenue from closures this month?"

---

## Phase 2: Outbound Email Infrastructure

### Service: Resend
- **Sending domain:** `airful.work`
- **Free tier:** 3,000 emails/month
- **Cost:** $0 to start, $20/mo if >3K emails

### Setup Steps
1. **Create Resend account** and add `airful.work` as a sending domain
2. **Configure DNS records** — Add SPF, DKIM, and DMARC records on `airful.work` (Resend provides these)
3. **Create `email_campaigns` table** in Supabase to track outreach:
   - `id`, `organization_id`, `name`, `template_id` (FK to outbound_templates), `query_criteria` (JSONB — the search params used), `status`, `created_by`, `created_at`
4. **Create `email_sends` table** to track individual sends:
   - `id`, `campaign_id`, `candidate_id`, `to_email`, `subject`, `body_html`, `status` (queued/sent/delivered/opened/clicked/bounced), `resend_id`, `sent_at`, `opened_at`, `clicked_at`
5. **Deploy Supabase Edge Function** (`send-outbound`) that:
   - Takes a campaign_id
   - Fetches candidates + template
   - Personalizes (name, tech stack, position)
   - Calls Resend API to send
   - Updates `email_sends` with status
6. **Store Resend API key** as Supabase secret (`RESEND_API_KEY`)

### Workflow
```
1. Query DB → shortlist candidates
2. Select outbound template (from outbound_templates table)
3. Create campaign → inserts into email_campaigns
4. Trigger edge function → sends via Resend from @airful.work
5. Track opens/clicks via Resend webhooks → updates email_sends
```

### Deliverability Best Practices
- Warm up domain gradually (50 emails/day week 1, ramp up)
- Use existing outbound_templates table for message copy
- Personalize subject + body with candidate name and tech stack
- Add unsubscribe link to comply with CAN-SPAM

---

## Verification
- Run `list_tables` to confirm all 28 tables created
- Run `execute_sql` with COUNT(*) on key tables to verify row counts
- Run the 3 sample recruitment matching queries above
- Confirm indexes exist via `pg_indexes` query
