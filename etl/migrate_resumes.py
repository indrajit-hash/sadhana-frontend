#!/usr/bin/env python3
"""
Migrate resumes from Coda to Supabase Storage.

Fetches resume attachment URLs from the Coda "AF Master Candidate pool" table
(using valueFormat=rich), downloads the PDFs, uploads them to Supabase Storage,
and updates the candidate's resume_url with the public Supabase URL.

Usage:
    python3 migrate_resumes.py              # Full migration
    python3 migrate_resumes.py --dry-run    # Preview without downloading/uploading
    python3 migrate_resumes.py --limit 10   # Process only first 10 candidates
"""

import functools
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

# Force unbuffered output for background execution
print = functools.partial(print)  # type: ignore

# ── Config ──────────────────────────────────────────────────────────────────

CODA_API_TOKEN = "4e2e5bbd-dcbb-42de-8a7e-98b9e0c9c225"
CODA_DOC_ID = "gwQ0vX_Uyg"
CODA_TABLE_ID = "grid-z1yTBHl3EW"

SUPABASE_URL = "https://uswxeoeodqyplxtchghh.supabase.co"
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzd3hlb2VvZHF5cGx4dGNoZ2hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODU2MzksImV4cCI6MjA3MzM2MTYzOX0.itiOfDlaKUjs2ql06_xgtgLcgiUG17dtRV7-VF45rqk"
STORAGE_BUCKET = "resumes"

# Rate limiting
CODA_DELAY = 0.08        # ~12 req/s (limit is 100/6s)
DOWNLOAD_DELAY = 0.05    # Gentle on codahosted.io
UPLOAD_DELAY = 0.1       # Gentle on Supabase Storage

# Progress file to resume interrupted migrations
PROGRESS_FILE = Path(__file__).parent / ".resume_migration_progress.json"


# ── Helpers ─────────────────────────────────────────────────────────────────

def coda_request(endpoint: str, params: dict = None) -> dict:
    """Make a GET request to the Coda API."""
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


def iter_coda_rows():
    """Yield rows from the Coda table page-by-page with valueFormat=rich."""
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

        data = coda_request(
            f"/docs/{CODA_DOC_ID}/tables/{CODA_TABLE_ID}/rows",
            params,
        )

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
    """Extract clean email from Coda rich value (may be a dict or string)."""
    if isinstance(email_val, dict):
        url = email_val.get("url", "")
        if url:
            return url.strip().lower()
        name = email_val.get("name", "")
        if "@" in name:
            return name.strip().lower()
    if isinstance(email_val, str):
        # Strip markdown formatting
        clean = re.sub(r'[`*]', '', email_val).strip().lower()
        if "@" in clean:
            return clean
    return None


def extract_name(name_val) -> str | None:
    """Extract clean name from Coda rich value."""
    if isinstance(name_val, str):
        return re.sub(r'[`*]', '', name_val).strip()
    if isinstance(name_val, dict):
        return name_val.get("name", "").strip()
    return None


def extract_resume_info(resume_val) -> tuple[str | None, str | None]:
    """
    Extract (filename, download_url) from the Resume column rich value.
    Returns (None, None) if no resume attachment.
    """
    if not resume_val:
        return None, None

    # Resume is an array of ImageObject/attachment dicts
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
    """Download a file from a URL, return bytes or None on failure."""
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
    """Sanitize filename for storage."""
    # Remove problematic characters but keep basic punctuation
    clean = re.sub(r'[^\w\s\-_.]', '', name)
    clean = re.sub(r'\s+', '_', clean.strip())
    return clean or "resume.pdf"


def upload_to_supabase_storage(candidate_id: str, filename: str, data: bytes) -> str | None:
    """
    Upload file to Supabase Storage. Returns public URL or None.
    Path format: {candidate_id}/{timestamp}-{filename}
    """
    safe_name = sanitize_filename(filename)
    timestamp = int(time.time() * 1000)
    storage_path = f"{candidate_id}/{timestamp}-{safe_name}"

    upload_url = f"{SUPABASE_URL}/storage/v1/object/{STORAGE_BUCKET}/{urllib.parse.quote(storage_path, safe='/')}"

    # Determine content type
    content_type = "application/pdf"
    if safe_name.lower().endswith(".docx"):
        content_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    elif safe_name.lower().endswith(".doc"):
        content_type = "application/msword"

    req = urllib.request.Request(
        upload_url,
        data=data,
        method="POST",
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
    """Update the candidate's resume_url in Supabase."""
    url = f"{SUPABASE_URL}/rest/v1/candidates?id=eq.{candidate_id}"
    body = json.dumps({"resume_url": public_url}).encode()

    req = urllib.request.Request(
        url,
        data=body,
        method="PATCH",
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
    """
    Load all candidates from Supabase, keyed by lowercase email.
    Returns { email: { id, full_name, resume_url } }
    """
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
    """Load set of already-processed candidate IDs."""
    if PROGRESS_FILE.exists():
        data = json.loads(PROGRESS_FILE.read_text())
        return set(data.get("processed", []))
    return set()


def save_progress(processed: set[str]):
    """Save processed candidate IDs."""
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
    print("Resume Migration: Coda → Supabase Storage")
    print("=" * 60)
    if dry_run:
        print("** DRY RUN — no downloads or uploads **")
    if limit:
        print(f"** Limited to {limit} candidates **")
    print()

    # Step 1: Load Supabase candidates (for matching)
    sb_candidates = load_supabase_candidates()
    print()

    # Step 2: Load progress for resumability
    processed = load_progress()
    if processed:
        print(f"Resuming: {len(processed)} already processed")

    # Step 3: Process Coda rows page-by-page (streaming)
    print("Processing Coda rows (streaming, valueFormat=rich)...")
    stats = {
        "total": 0,
        "has_resume": 0,
        "matched": 0,
        "already_has_url": 0,
        "downloaded": 0,
        "uploaded": 0,
        "updated": 0,
        "skipped_processed": 0,
        "no_match": 0,
        "no_resume": 0,
        "download_failed": 0,
        "upload_failed": 0,
    }

    for i, row in enumerate(iter_coda_rows()):
        if limit and stats["updated"] >= limit:
            print(f"\nReached limit of {limit}, stopping.")
            break

        values = row.get("values", {})
        email = extract_email(values.get("Email"))
        name = extract_name(values.get("Full Name")) or "Unknown"
        filename, resume_url = extract_resume_info(values.get("Resume"))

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

        # Skip if already processed in a previous run
        if cid in processed:
            stats["skipped_processed"] += 1
            continue

        # Skip if candidate already has a valid Supabase Storage URL
        existing_url = candidate.get("resume_url") or ""
        if existing_url.startswith(SUPABASE_URL):
            stats["already_has_url"] += 1
            processed.add(cid)
            continue

        # Progress output
        if stats["matched"] % 50 == 0 or stats["matched"] <= 5:
            print(f"[{stats['matched']:5d}] {name[:30]:30s} | {email[:35]:35s} | {filename}")

        if dry_run:
            stats["updated"] += 1
            continue

        # Download from Coda
        pdf_data = download_file(resume_url)
        if not pdf_data:
            stats["download_failed"] += 1
            continue
        stats["downloaded"] += 1
        time.sleep(DOWNLOAD_DELAY)

        # Upload to Supabase Storage
        public_url = upload_to_supabase_storage(cid, filename, pdf_data)
        if not public_url:
            stats["upload_failed"] += 1
            continue
        stats["uploaded"] += 1
        time.sleep(UPLOAD_DELAY)

        # Update candidate record
        if update_candidate_resume_url(cid, public_url):
            stats["updated"] += 1
            processed.add(cid)
            # Save progress every 100 candidates
            if len(processed) % 100 == 0:
                save_progress(processed)
        else:
            stats["upload_failed"] += 1

    # Final save
    if not dry_run:
        save_progress(processed)

    # Print summary
    print()
    print("=" * 60)
    print("Migration Summary")
    print("=" * 60)
    print(f"  Total Coda rows:        {stats['total']:,}")
    print(f"  With resume attachment:  {stats['has_resume']:,}")
    print(f"  Matched to Supabase:     {stats['matched']:,}")
    print(f"  No match (no email/candidate): {stats['no_match']:,}")
    print(f"  Already had Storage URL: {stats['already_has_url']:,}")
    print(f"  Skipped (prev. run):     {stats['skipped_processed']:,}")
    print(f"  Downloaded:              {stats['downloaded']:,}")
    print(f"  Uploaded:                {stats['uploaded']:,}")
    print(f"  DB records updated:      {stats['updated']:,}")
    print(f"  Download failures:       {stats['download_failed']:,}")
    print(f"  Upload failures:         {stats['upload_failed']:,}")
    print("=" * 60)


if __name__ == "__main__":
    main()
