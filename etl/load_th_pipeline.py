#!/usr/bin/env python3
"""Load TH Candidate Pipeline into Supabase candidates table."""

import csv
import json
import re
import urllib.request
import urllib.error

CSV_PATH = "/Users/avi/Library/CloudStorage/GoogleDrive-avi@airful.io/Shared drives/Airful Operations/Coda data dump/Internal/TH Candidate Pool/TH Candidate Pipeline.csv"

SUPABASE_URL = "https://uswxeoeodqyplxtchghh.supabase.co"
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzd3hlb2VvZHF5cGx4dGNoZ2hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODU2MzksImV4cCI6MjA3MzM2MTYzOX0.itiOfDlaKUjs2ql06_xgtgLcgiUG17dtRV7-VF45rqk"
ORG_ID = "a323a968-850a-4ad6-8b25-a37692201ad9"

# Technology column name -> normalized tech name
TECH_COL_MAP = {
    "Yrs. exp. Javascript": "JavaScript",
    "Yrs. exp. Nodejs": "Node.js",
    "Yrs. exp. Python": "Python",
    "Yrs. exp. AWS": "AWS",
    "Yrs. exp. Github": "GitHub",
    "Yrs. exp. Figma": "Figma",
    "Yrs. exp. React Nati": "React Native",
    "Yrs. exp. PHP using MVC": "PHP MVC",
    "Yrs. exp. Laravel": "Laravel",
    "Yrs. exp. MySQL": "MySQL",
    "Yrs. exp. Firebase": "Firebase",
    "Yrs. exp. iOS": "iOS",
    "Yrs. exp. Swift": "Swift",
    "Yrs. exp. Angular": "Angular",
    "Yrs. exp. Primary OS": None,  # Skip - not a tech skill
    "Yrs. exp.Java": "Java",
    "Yrs. exp. Android": "Android",
    "Yrs. exp. Shopify": "Shopify",
    "Yrs. exp. HTML": "HTML",
    "Yrs. exp. PowerBI": "Power BI",
    "Yrs. exp. Vue": "Vue.js",
    "Yrs. exp. React": "React",
    "Yrs. exp. C#": "C#",
    "Yrs. exp. dot net": ".NET",
}


def strip_markdown(s):
    if not s:
        return s
    return re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', s)


def clean_str(s):
    if not s or not s.strip():
        return None
    return strip_markdown(s.strip())


def parse_date_informal(val):
    """Parse dates like 'Feb 24, 2024, 07:54' to ISO."""
    if not val or not val.strip():
        return None
    val = val.strip()
    # Try parsing informal date
    import datetime
    for fmt in [
        "%b %d, %Y, %H:%M",
        "%b %d, %Y",
        "%Y-%m-%dT%H:%M:%S",
    ]:
        try:
            dt = datetime.datetime.strptime(val, fmt)
            return dt.strftime("%Y-%m-%dT%H:%M:%S+05:30")
        except ValueError:
            continue
    return None


def build_tech_stack(row):
    """Build tech_stack string from Yrs. exp columns and 'What's your tech stack'."""
    techs = []
    for col, tech_name in TECH_COL_MAP.items():
        if tech_name and row.get(col, '').strip():
            val = row[col].strip()
            try:
                years = float(val)
                if years > 0:
                    techs.append(f"{tech_name} ({val}yr)")
            except ValueError:
                techs.append(tech_name)

    # Also include the free-text tech stack
    free_text = clean_str(row.get("What's your tech stack", ''))
    if free_text:
        techs.append(free_text)

    return ", ".join(techs) if techs else None


def get_existing_emails():
    """Fetch all existing emails from DB."""
    existing = set()
    offset = 0
    while True:
        url = f'{SUPABASE_URL}/rest/v1/candidates?select=email&email=not.is.null&offset={offset}&limit=1000'
        req = urllib.request.Request(url)
        req.add_header('apikey', ANON_KEY)
        req.add_header('Authorization', f'Bearer {ANON_KEY}')
        resp = urllib.request.urlopen(req)
        data = json.loads(resp.read())
        if not data:
            break
        for d in data:
            if d.get('email'):
                existing.add(d['email'].strip().lower())
        offset += 1000
        if len(data) < 1000:
            break
    return existing


def post_batch(records, table="candidates"):
    """POST a batch of records to Supabase REST API."""
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    data = json.dumps(records).encode('utf-8')
    req = urllib.request.Request(url, data=data, method='POST')
    req.add_header('apikey', ANON_KEY)
    req.add_header('Authorization', f'Bearer {ANON_KEY}')
    req.add_header('Content-Type', 'application/json')
    req.add_header('Prefer', 'return=minimal')
    try:
        resp = urllib.request.urlopen(req)
        return True, resp.status
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8')
        return False, f"HTTP {e.code}: {body[:500]}"


def main():
    # Read CSV
    with open(CSV_PATH, 'r') as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    print(f"Parsed {len(rows)} rows from TH Candidate Pipeline")

    # Get existing emails for dedup
    print("Fetching existing emails from DB...")
    existing_emails = get_existing_emails()
    print(f"Found {len(existing_emails)} existing emails")

    records = []
    skipped_dup = 0
    skipped_no_email = 0
    seen_emails = set()

    for row in rows:
        email = clean_str(row.get("What's your email id", ''))
        if email:
            email = email.lower().strip()

        if not email or '@' not in email:
            # Still insert candidates without email - they might have phone
            phone = clean_str(row.get("What's your phone number", ''))
            name = clean_str(row.get("What's your name", ''))
            if not phone and not name:
                skipped_no_email += 1
                continue

        if email and email in existing_emails:
            skipped_dup += 1
            continue

        if email and email in seen_emails:
            skipped_dup += 1
            continue
        if email:
            seen_emails.add(email)

        tech_stack = build_tech_stack(row)
        created_at = parse_date_informal(row.get('Created on', ''))
        updated_at = parse_date_informal(row.get('Modified on', ''))

        tagged_jr = clean_str(row.get("Tagged JR", ''))
        th_notes = clean_str(row.get("TH Notes", ''))
        resume_text = clean_str(row.get("Resume Raw Text Dump", ''))

        # Build comments from TH-specific fields
        comments_parts = []
        if tagged_jr:
            comments_parts.append(f"Tagged JR: {tagged_jr}")
        if th_notes:
            comments_parts.append(f"TH Notes: {th_notes}")
        comments = "; ".join(comments_parts) if comments_parts else None

        record = {
            "organization_id": ORG_ID,
            "full_name": clean_str(row.get("What's your name", '')),
            "first_name": clean_str(row.get("First Name", '')),
            "email": email,
            "phone": clean_str(row.get("What's your phone number", '')),
            "general_status": clean_str(row.get("Candidate Status", '')),
            "tech_stack": tech_stack,
            "work_samples_url": clean_str(row.get("Portfolio Link", '')),
            "resume_url": clean_str(row.get("Original Resume", '')),
            "source_name": clean_str(row.get("Source", '')) or "TH Candidate Pipeline",
            "suitable_for_client": "Tempest House",
            "comments": comments,
            "about_self": resume_text[:5000] if resume_text else None,
            "created_by_name": clean_str(row.get("Created by", '')),
            "modified_by_name": clean_str(row.get("Modified by", '')),
            "created_at": created_at or "2026-01-31T00:00:00+05:30",
            "updated_at": updated_at or "2026-01-31T00:00:00+05:30",
        }
        records.append(record)

    print(f"Prepared {len(records)} new records")
    print(f"Skipped: {skipped_dup} duplicates, {skipped_no_email} no identifier")
    print(f"Inserting in batches of 100...")

    batch_size = 100
    total_inserted = 0
    errors = []

    for i in range(0, len(records), batch_size):
        batch = records[i:i + batch_size]
        batch_num = i // batch_size + 1
        ok, result = post_batch(batch)
        if ok:
            total_inserted += len(batch)
            print(f"  Batch {batch_num}: {len(batch)} records OK (total: {total_inserted})")
        else:
            print(f"  Batch {batch_num}: FAILED - {result}")
            # Try one-by-one
            for j, rec in enumerate(batch):
                ok2, result2 = post_batch([rec])
                if ok2:
                    total_inserted += 1
                else:
                    print(f"    Row {i+j} ({rec.get('full_name','?')}): {result2[:200]}")
                    errors.append((rec.get('full_name'), result2))

    print(f"\nDone. Inserted: {total_inserted}/{len(records)}")
    if errors:
        print(f"Errors: {len(errors)}")
        for name, err in errors[:5]:
            print(f"  {name}: {err[:150]}")


if __name__ == '__main__':
    main()
