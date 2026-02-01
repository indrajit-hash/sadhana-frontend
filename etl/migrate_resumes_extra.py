#!/usr/bin/env python3
"""
Migrate resumes from additional Coda tables to Supabase Storage.

Covers tables NOT in the original migration (AF General Staffing):
  - AF Staffing AI Screener: Screener Master Pool (10,000 rows)
  - AF Staffing AI Screener: New Candidate DB for AI 1st Pass (3,904 rows)
  - AF Candidate Datasets: Master Candidate Pool (25 rows)

Only updates candidates whose resume_url is still a bare filename
(not yet a Supabase Storage URL).

Usage:
    python3 migrate_resumes_extra.py              # Full migration
    python3 migrate_resumes_extra.py --dry-run    # Preview only
    python3 migrate_resumes_extra.py --limit 10   # Process first 10
"""

import functools
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

print = functools.partial(print, flush=True)  # type: ignore

# ── Config ──────────────────────────────────────────────────────────────────

CODA_API_TOKEN = "4e2e5bbd-dcbb-42de-8a7e-98b9e0c9c225"

SUPABASE_URL = "https://uswxeoeodqyplxtchghh.supabase.co"
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzd3hlb2VvZHF5cGx4dGNoZ2hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODU2MzksImV4cCI6MjA3MzM2MTYzOX0.itiOfDlaKUjs2ql06_xgtgLcgiUG17dtRV7-VF45rqk"
STORAGE_BUCKET = "resumes"

# Tables to process: (label, doc_id, table_id, resume_column_name)
# NOTE: Screener AF Master Candidate Pool is a cross-doc sync from
# AF General Staffing (gwQ0vX_Uyg) — already covered by migrate_resumes.py.
CODA_TABLES = [
    (
        "New Candidate DB for AI 1st Pass",
        "AasiCmeKNy",
        "grid-Cauh2P7aQ6",
        "CV's",
    ),
    (
        "AF Candidate Datasets - Master Pool",
        "1TnBcSXIs1",
        "grid-t493h-zkFW",
        "Resume",
    ),
]

CODA_DELAY = 0.08
DOWNLOAD_DELAY = 0.05
UPLOAD_DELAY = 0.1

PROGRESS_FILE = Path(__file__).parent / ".resume_migration_extra_progress.json"


# ── Helpers (same as migrate_resumes.py) ─────────────────────────────────

def coda_request(endpoint: str, params: dict = None) -> dict:
    url = f"https://coda.io/apis/v1{endpoint}"
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {CODA_API_TOKEN}",
    })
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = min(2 ** attempt * 2, 30)
                print(f"  Rate limited, waiting {wait}s...")
                time.sleep(wait)
                continue
            raise
        except urllib.error.URLError:
            if attempt < 2:
                time.sleep(2)
                continue
            raise
    return {}


def iter_coda_rows(doc_id: str, table_id: str):
    page_token = None
    page = 0
    total = 0
    while True:
        params = {
            "valueFormat": "rich",
            "useColumnNames": "true",
            "limit": "200",
        }
        if page_token:
            params["pageToken"] = page_token
        data = coda_request(f"/docs/{doc_id}/tables/{table_id}/rows", params)
        items = data.get("items", [])
        total += len(items)
        page += 1
        print(f"  Coda page {page}: {len(items)} rows (total: {total})")
        for item in items:
            yield item
        next_page = data.get("nextPageToken")
        if not next_page or not items:
            break
        page_token = next_page
        time.sleep(CODA_DELAY)


def extract_email(email_val) -> str | None:
    if isinstance(email_val, dict):
        url = email_val.get("url", "")
        if url:
            return url.strip().lower()
        name = email_val.get("name", "")
        if "@" in name:
            return name.strip().lower()
    if isinstance(email_val, str):
        clean = re.sub(r'[`*]', '', email_val).strip().lower()
        if "@" in clean:
            return clean
    return None


def extract_name(name_val) -> str | None:
    if isinstance(name_val, str):
        return re.sub(r'[`*]', '', name_val).strip()
    if isinstance(name_val, dict):
        return name_val.get("name", "").strip()
    return None


def extract_resume_info(resume_val) -> tuple[str | None, str | None]:
    if not resume_val:
        return None, None
    attachments = resume_val if isinstance(resume_val, list) else [resume_val]
    for att in attachments:
        if not isinstance(att, dict):
            continue
        url = att.get("url", "")
        name = att.get("name", "")
        status = att.get("status", "")
        if url and (status == "live" or "codahosted.io" in url):
            return name or "resume.pdf", url
    return None, None


def download_file(url: str) -> bytes | None:
    req = urllib.request.Request(url)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.read()
        except Exception as e:
            if attempt < 2:
                time.sleep(2)
                continue
            print(f"    Download failed after 3 attempts: {e}")
            return None
    return None


def sanitize_filename(name: str) -> str:
    clean = re.sub(r'[^\w\s\-_.]', '', name)
    clean = re.sub(r'\s+', '_', clean.strip())
    return clean or "resume.pdf"


def upload_to_supabase_storage(candidate_id: str, filename: str, data: bytes) -> str | None:
    safe_name = sanitize_filename(filename)
    timestamp = int(time.time() * 1000)
    storage_path = f"{candidate_id}/{timestamp}-{safe_name}"
    upload_url = f"{SUPABASE_URL}/storage/v1/object/{STORAGE_BUCKET}/{urllib.parse.quote(storage_path, safe='/')}"

    content_type = "application/pdf"
    if safe_name.lower().endswith(".docx"):
        content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif safe_name.lower().endswith(".doc"):
        content_type = "application/msword"

    req = urllib.request.Request(
        upload_url, data=data, method="POST",
        headers={
            "apikey": ANON_KEY,
            "Authorization": f"Bearer {ANON_KEY}",
            "Content-Type": content_type,
            "x-upsert": "true",
        },
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                resp.read()
                public_url = f"{SUPABASE_URL}/storage/v1/object/public/{STORAGE_BUCKET}/{urllib.parse.quote(storage_path, safe='/')}"
                return public_url
        except urllib.error.HTTPError as e:
            body = e.read().decode() if e.fp else ""
            if attempt < 2:
                time.sleep(2)
                continue
            print(f"    Upload failed: {e.code} {body[:200]}")
            return None
        except Exception as e:
            if attempt < 2:
                time.sleep(2)
                continue
            print(f"    Upload failed: {e}")
            return None
    return None


def update_candidate_resume_url(candidate_id: str, public_url: str) -> bool:
    url = f"{SUPABASE_URL}/rest/v1/candidates?id=eq.{candidate_id}"
    body = json.dumps({"resume_url": public_url}).encode()
    req = urllib.request.Request(
        url, data=body, method="PATCH",
        headers={
            "apikey": ANON_KEY,
            "Authorization": f"Bearer {ANON_KEY}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            resp.read()
            return True
    except Exception as e:
        print(f"    DB update failed: {e}")
        return False


def load_supabase_candidates() -> dict[str, dict]:
    print("Loading candidates from Supabase...")
    candidates = {}
    offset = 0
    batch_size = 1000
    while True:
        url = (
            f"{SUPABASE_URL}/rest/v1/candidates"
            f"?select=id,full_name,email,resume_url"
            f"&email=not.is.null"
            f"&order=id"
            f"&offset={offset}&limit={batch_size}"
        )
        req = urllib.request.Request(url, headers={
            "apikey": ANON_KEY,
            "Authorization": f"Bearer {ANON_KEY}",
        })
        with urllib.request.urlopen(req, timeout=30) as resp:
            rows = json.loads(resp.read())
        if not rows:
            break
        for r in rows:
            email = (r.get("email") or "").strip().lower()
            if email and "@" in email:
                candidates[email] = {
                    "id": r["id"],
                    "full_name": r.get("full_name"),
                    "resume_url": r.get("resume_url"),
                }
        offset += batch_size
        print(f"  Loaded {offset} candidates...")
    print(f"  Total candidates with email: {len(candidates)}")
    return candidates


def load_progress() -> set[str]:
    if PROGRESS_FILE.exists():
        data = json.loads(PROGRESS_FILE.read_text())
        return set(data.get("processed", []))
    return set()


def save_progress(processed: set[str]):
    PROGRESS_FILE.write_text(json.dumps({
        "processed": list(processed),
        "updated_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
    }))


# ── Main ────────────────────────────────────────────────────────────────────

def main():
    dry_run = "--dry-run" in sys.argv
    limit = None
    if "--limit" in sys.argv:
        idx = sys.argv.index("--limit")
        if idx + 1 < len(sys.argv):
            limit = int(sys.argv[idx + 1])

    print("=" * 60)
    print("Resume Migration: Extra Coda Tables → Supabase Storage")
    print("=" * 60)
    if dry_run:
        print("** DRY RUN — no downloads or uploads **")
    if limit:
        print(f"** Limited to {limit} candidates **")
    print()

    sb_candidates = load_supabase_candidates()
    print()

    processed = load_progress()
    if processed:
        print(f"Resuming: {len(processed)} already processed")
    print()

    grand_stats = {
        "total": 0, "has_resume": 0, "matched": 0, "already_has_url": 0,
        "downloaded": 0, "uploaded": 0, "updated": 0, "skipped_processed": 0,
        "no_match": 0, "no_resume": 0, "download_failed": 0, "upload_failed": 0,
    }
    hit_limit = False

    for label, doc_id, table_id, resume_col in CODA_TABLES:
        if hit_limit:
            break

        print("-" * 60)
        print(f"Table: {label}")
        print(f"  Doc: {doc_id}  Table: {table_id}")
        print(f"  Resume column: \"{resume_col}\"")
        print("-" * 60)

        stats = {
            "total": 0, "has_resume": 0, "matched": 0, "already_has_url": 0,
            "downloaded": 0, "uploaded": 0, "updated": 0, "skipped_processed": 0,
            "no_match": 0, "no_resume": 0, "download_failed": 0, "upload_failed": 0,
        }

        for row in iter_coda_rows(doc_id, table_id):
            if limit and grand_stats["updated"] >= limit:
                print(f"\nReached limit of {limit}, stopping.")
                hit_limit = True
                break

            values = row.get("values", {})

            # Try multiple possible email column names
            email = (
                extract_email(values.get("Email"))
                or extract_email(values.get("Email Address"))
                or extract_email(values.get("email"))
                or extract_email(values.get("Candidate Email"))
            )

            name = (
                extract_name(values.get("Full Name"))
                or extract_name(values.get("Name"))
                or extract_name(values.get("Candidate Name"))
                or "Unknown"
            )

            filename, resume_url = extract_resume_info(values.get(resume_col))

            stats["total"] += 1

            if not resume_url:
                stats["no_resume"] += 1
                continue
            stats["has_resume"] += 1

            if not email:
                stats["no_match"] += 1
                continue

            candidate = sb_candidates.get(email)
            if not candidate:
                stats["no_match"] += 1
                continue

            stats["matched"] += 1
            cid = candidate["id"]

            if cid in processed:
                stats["skipped_processed"] += 1
                continue

            existing_url = candidate.get("resume_url") or ""
            if existing_url.startswith(SUPABASE_URL):
                stats["already_has_url"] += 1
                processed.add(cid)
                continue

            if stats["matched"] % 50 == 0 or stats["matched"] <= 5:
                print(f"[{stats['matched']:5d}] {name[:30]:30s} | {email[:35]:35s} | {filename}")

            if dry_run:
                stats["updated"] += 1
                grand_stats["updated"] += 1
                continue

            pdf_data = download_file(resume_url)
            if not pdf_data:
                stats["download_failed"] += 1
                continue
            stats["downloaded"] += 1
            time.sleep(DOWNLOAD_DELAY)

            public_url = upload_to_supabase_storage(cid, filename, pdf_data)
            if not public_url:
                stats["upload_failed"] += 1
                continue
            stats["uploaded"] += 1
            time.sleep(UPLOAD_DELAY)

            if update_candidate_resume_url(cid, public_url):
                stats["updated"] += 1
                grand_stats["updated"] += 1
                processed.add(cid)
                if len(processed) % 50 == 0:
                    save_progress(processed)
            else:
                stats["upload_failed"] += 1

        # Per-table summary
        print(f"\n  {label} summary:")
        print(f"    Rows: {stats['total']:,}  |  Resumes: {stats['has_resume']:,}  |  Matched: {stats['matched']:,}")
        print(f"    Already migrated: {stats['already_has_url']:,}  |  Updated: {stats['updated']:,}")
        print(f"    Download fail: {stats['download_failed']:,}  |  Upload fail: {stats['upload_failed']:,}")
        print()

        # Accumulate grand stats
        for k in grand_stats:
            if k != "updated":  # already tracked above for limit
                grand_stats[k] += stats[k]

    if not dry_run:
        save_progress(processed)

    print()
    print("=" * 60)
    print("Grand Migration Summary (Extra Tables)")
    print("=" * 60)
    print(f"  Total Coda rows:        {grand_stats['total']:,}")
    print(f"  With resume attachment:  {grand_stats['has_resume']:,}")
    print(f"  Matched to Supabase:     {grand_stats['matched']:,}")
    print(f"  No match:                {grand_stats['no_match']:,}")
    print(f"  Already had Storage URL: {grand_stats['already_has_url']:,}")
    print(f"  Skipped (prev. run):     {grand_stats['skipped_processed']:,}")
    print(f"  Downloaded:              {grand_stats['downloaded']:,}")
    print(f"  Uploaded:                {grand_stats['uploaded']:,}")
    print(f"  DB records updated:      {grand_stats['updated']:,}")
    print(f"  Download failures:       {grand_stats['download_failed']:,}")
    print(f"  Upload failures:         {grand_stats['upload_failed']:,}")
    print("=" * 60)


if __name__ == "__main__":
    main()
