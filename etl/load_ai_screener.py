#!/usr/bin/env python3
"""Load candidates from AF-Staffing-AI-Screener into Supabase."""

import csv
import json
import os
import glob
import re
import urllib.request
import urllib.error

BASE = "/Users/avi/Library/CloudStorage/GoogleDrive-avi@airful.io/Shared drives/Airful Operations/Coda data dump/Internal/AF-Staffing-AI-Screener"
SUPABASE_URL = "https://uswxeoeodqyplxtchghh.supabase.co"
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzd3hlb2VvZHF5cGx4dGNoZ2hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODU2MzksImV4cCI6MjA3MzM2MTYzOX0.itiOfDlaKUjs2ql06_xgtgLcgiUG17dtRV7-VF45rqk"
ORG_ID = "a323a968-850a-4ad6-8b25-a37692201ad9"


def strip_markdown(s):
    if not s:
        return s
    return re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', s)


def clean_str(s):
    if not s or not s.strip():
        return None
    return strip_markdown(s.strip())


def parse_exp(val):
    """Parse work experience like '7Y 0 M' or '3.5' to float years."""
    if not val or not val.strip():
        return None
    val = val.strip()
    # Try "XY M M" format
    m = re.match(r'(\d+)\s*Y\s*(\d+)\s*M', val, re.IGNORECASE)
    if m:
        return float(m.group(1)) + float(m.group(2)) / 12
    # Try plain number
    try:
        n = float(re.sub(r'[^\d.]', '', val))
        if n > 99:
            return None
        return n
    except:
        return None


def parse_salary_lpa(val):
    """Parse salary like 'INR 4.0 L' or '4.5' to float LPA."""
    if not val or not val.strip():
        return None
    val = val.strip()
    # Remove INR prefix, commas
    cleaned = re.sub(r'(INR|Rs\.?|₹)\s*', '', val, flags=re.IGNORECASE)
    cleaned = cleaned.replace(',', '').strip()
    m = re.search(r'([\d.]+)\s*(L|Lac|Lakh|LPA)', cleaned, re.IGNORECASE)
    if m:
        return float(m.group(1))
    try:
        n = float(re.sub(r'[^\d.]', '', cleaned))
        if n > 500:
            return None
        return n
    except:
        return None


def parse_timestamp(val):
    if not val or not val.strip():
        return None
    val = val.strip()
    if re.match(r'\d{4}-\d{2}-\d{2}T', val):
        return val
    return None


def get_existing_emails():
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


def post_batch(records):
    url = f"{SUPABASE_URL}/rest/v1/candidates"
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


def parse_atom_format(csvfile, source_name):
    """Parse 18-col atom/Naukri search format."""
    records = []
    with open(csvfile, 'r', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            email = clean_str(row.get('Email', ''))
            if email:
                email = email.lower()

            name = clean_str(row.get('Candidate Name', ''))
            phone = clean_str(row.get('Contact No.', ''))
            exp = parse_exp(row.get('Work Exp', ''))
            salary = parse_salary_lpa(row.get('Annual Salary', ''))
            city = clean_str(row.get('Current Location', ''))
            pref_city = clean_str(row.get('Preferred Location', ''))
            employer = clean_str(row.get('Current Employer', ''))
            designation = clean_str(row.get('Designation', ''))
            resume_title = clean_str(row.get('Resume Title', ''))
            ug = clean_str(row.get('U.G. Course', ''))
            pg = clean_str(row.get('P. G. Course', ''))

            # Build tech_stack from resume title (often contains tech keywords)
            tech_stack = resume_title

            # Build education string
            edu_parts = []
            if ug:
                edu_parts.append(f"UG: {ug}")
            if pg:
                edu_parts.append(f"PG: {pg}")
            education = "; ".join(edu_parts) if edu_parts else None

            records.append({
                "organization_id": ORG_ID,
                "full_name": name,
                "email": email,
                "phone": phone,
                "years_experience": exp,
                "current_ctc_lpa": salary,
                "city_of_residence": city,
                "preferred_cities": pref_city,
                "previous_work_exp": f"{employer} - {designation}" if employer else None,
                "tech_stack": tech_stack,
                "educational_qualification": education,
                "position_name": designation,
                "source_name": source_name,
                "suitable_for_client": "Concentrix",
                "created_at": "2026-01-31T00:00:00+05:30",
                "updated_at": "2026-01-31T00:00:00+05:30",
            })
    return records


def parse_job_posting_format(csvfile, source_name):
    """Parse Naukri job posting application format (39-79 cols)."""
    records = []
    with open(csvfile, 'r', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            email = clean_str(row.get('Email ID', ''))
            if email:
                email = email.lower()

            name = clean_str(row.get('Name', ''))
            phone = clean_str(row.get('Phone Number', ''))
            exp = parse_exp(row.get('Total Experience', ''))
            salary = parse_salary_lpa(row.get('Curr. CTC', '') or row.get('Annual Salary', ''))
            city = clean_str(row.get('Current Location', ''))
            pref_city = clean_str(row.get('Preferred Locations', ''))
            employer = clean_str(row.get('Curr. Company name', ''))
            designation = clean_str(row.get('Curr. Company Designation', ''))
            skills = clean_str(row.get('Key Skills', ''))
            ug = clean_str(row.get('UG qualification', ''))
            pg = clean_str(row.get('PG qualification', ''))
            dob = clean_str(row.get('Date of Birth', ''))
            notice = clean_str(row.get('Notice Period', ''))

            # Parse notice period to days
            notice_days = None
            if notice:
                m = re.search(r'(\d+)', notice)
                if m:
                    notice_days = int(m.group(1))
                    if 'month' in notice.lower():
                        notice_days *= 30

            edu_parts = []
            if ug:
                edu_parts.append(f"UG: {ug}")
            if pg:
                edu_parts.append(f"PG: {pg}")
            education = "; ".join(edu_parts) if edu_parts else None

            records.append({
                "organization_id": ORG_ID,
                "full_name": name,
                "email": email,
                "phone": phone,
                "years_experience": exp,
                "current_ctc_lpa": salary,
                "city_of_residence": city,
                "preferred_cities": pref_city,
                "previous_work_exp": f"{employer} - {designation}" if employer else None,
                "tech_stack": skills,
                "educational_qualification": education,
                "position_name": designation,
                "notice_period_days": notice_days,
                "source_name": source_name,
                "suitable_for_client": "Concentrix",
                "created_at": "2026-01-31T00:00:00+05:30",
                "updated_at": "2026-01-31T00:00:00+05:30",
            })
    return records


def parse_screener_master(csvfile, source_name):
    """Parse screener master candidate pool format."""
    records = []
    with open(csvfile, 'r', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            email = clean_str(row.get('Email', ''))
            if email:
                email = email.lower()

            name = clean_str(row.get('Full name', ''))
            phone = clean_str(row.get('Phone', ''))
            exp = parse_exp(row.get('Prof exp', ''))
            ctc = parse_salary_lpa(row.get('Current CTC in LPA', ''))
            ectc = parse_salary_lpa(row.get('Expected CTC in LPA', ''))
            city = clean_str(row.get('City of residence', ''))
            pref_city = clean_str(row.get('Preferred city', ''))
            status = clean_str(row.get('General candidate status', ''))
            position = clean_str(row.get('Position name', ''))
            jr = clean_str(row.get('Suitable for JR', ''))
            end_user = clean_str(row.get('End user client', ''))
            source = clean_str(row.get('Source', ''))
            notice = clean_str(row.get('Notice period days', ''))
            created = parse_timestamp(row.get('Created on', ''))
            modified = parse_timestamp(row.get('Modified on', ''))

            notice_days = None
            if notice:
                try:
                    notice_days = int(float(notice))
                except:
                    pass

            records.append({
                "organization_id": ORG_ID,
                "full_name": name,
                "email": email,
                "phone": phone,
                "years_experience": exp,
                "current_ctc_lpa": ctc,
                "expected_ctc_lpa": ectc,
                "city_of_residence": city,
                "preferred_cities": pref_city,
                "general_status": status,
                "position_name": position,
                "suitable_for_jr": jr,
                "end_user_client": end_user,
                "notice_period_days": notice_days,
                "source_name": source or source_name,
                "created_at": created or "2026-01-31T00:00:00+05:30",
                "updated_at": modified or "2026-01-31T00:00:00+05:30",
            })
    return records


def parse_1st_pass(csvfile, source_name):
    """Parse AI 1st pass screener format."""
    records = []
    with open(csvfile, 'r', errors='replace') as f:
        reader = csv.DictReader(f)
        for row in reader:
            email = clean_str(row.get('Email', ''))
            if email:
                email = email.lower()

            name = clean_str(row.get('Name', ''))
            phone = clean_str(row.get('Phone', ''))
            skills = clean_str(row.get('Skills & Competencies', ''))
            companies = clean_str(row.get('Companies Worked At', ''))
            qualifications = clean_str(row.get('Qualifications', ''))
            dept = clean_str(row.get('Department/Function', ''))
            jr = clean_str(row.get('Applicable for JR', ''))
            position = clean_str(row.get('Position Name', ''))
            location = clean_str(row.get('Location', ''))
            ai_assessment = clean_str(row.get('AI Qualitative Assessment', ''))
            status = clean_str(row.get('Candidate Status', ''))
            created = parse_timestamp(row.get('Created on', ''))

            records.append({
                "organization_id": ORG_ID,
                "full_name": name,
                "email": email,
                "phone": phone,
                "tech_stack": skills,
                "previous_work_exp": companies,
                "educational_qualification": qualifications,
                "city_of_residence": location,
                "position_name": position,
                "suitable_for_jr": jr,
                "general_status": status,
                "airful_notes": ai_assessment[:2000] if ai_assessment else None,
                "source_name": source_name,
                "created_at": created or "2026-01-31T00:00:00+05:30",
                "updated_at": "2026-01-31T00:00:00+05:30",
            })
    return records


def main():
    print("Fetching existing emails from DB...")
    existing_emails = get_existing_emails()
    print(f"Found {len(existing_emails)} existing emails")

    all_records = []

    # 1. Atom format files (18 cols)
    atom_files = [
        "candidates/2026-01-31-trainer-atom-data.csv",
        "candidates/2026-01-31-tech-tl-data.csv",
        "candidates/2026-01-31-tl-ops-atom-data.csv",
        "candidates/2026-01-31-quality-evaluator-atom-data.csv",
        "candidates/2026-01-31-quality-supervisor-atom-data.csv",
        "candidates/2026-01-31-operations-manager-candidates.csv",
        "candidates/2026-01-31-travel-process-data.csv",
        "candidates/2026-01-31-cnx-candidates-sourced-via-naukri.csv",
        "candidates/2026-01-31-cnx-candidates-ai-assessment.csv",
    ]
    for f in atom_files:
        path = os.path.join(BASE, f)
        if os.path.exists(path):
            recs = parse_atom_format(path, os.path.basename(f).replace('.csv', ''))
            all_records.extend(recs)
            print(f"  {os.path.basename(f)}: {len(recs)} records")

    # 2. Job posting format files
    posting_files = [
        "candidates/2026-01-31-naukri-candidates-from-job.csv",
        "candidates/2026-01-31-retail-operations-head-textile.csv",
        "candidates/2026-01-31-tech-tl-job-posting-2.csv",
        "candidates/2026-01-31-underwriter-1.csv",
        "candidates/2026-01-31-underwriter-2.csv",
        "candidates/2026-01-31-underwriter-3.csv",
    ]
    for f in posting_files:
        path = os.path.join(BASE, f)
        if os.path.exists(path):
            recs = parse_job_posting_format(path, os.path.basename(f).replace('.csv', ''))
            all_records.extend(recs)
            print(f"  {os.path.basename(f)}: {len(recs)} records")

    # 3. Screener master pool
    path = os.path.join(BASE, "master/2026-01-31-screener-af-master-candidate-pool.csv")
    if os.path.exists(path):
        recs = parse_screener_master(path, "screener-af-master-candidate-pool")
        all_records.extend(recs)
        print(f"  screener-af-master-candidate-pool: {len(recs)} records")

    # 4. AI 1st pass
    path = os.path.join(BASE, "screener/2026-01-31-new-candidate-db-for-ai-1st-pass.csv")
    if os.path.exists(path):
        recs = parse_1st_pass(path, "ai-1st-pass-screener")
        all_records.extend(recs)
        print(f"  ai-1st-pass-screener: {len(recs)} records")

    print(f"\nTotal parsed: {len(all_records)}")

    # Deduplicate on email, keep first occurrence, skip existing
    seen = set()
    new_records = []
    skipped_dup = 0
    skipped_no_id = 0

    for rec in all_records:
        email = rec.get('email')
        if not email or '@' not in email:
            phone = rec.get('phone')
            name = rec.get('full_name')
            if not phone and not name:
                skipped_no_id += 1
                continue
            # Allow no-email records if they have phone+name
            if not phone or not name:
                skipped_no_id += 1
                continue

        if email:
            if email in existing_emails or email in seen:
                skipped_dup += 1
                continue
            seen.add(email)

        new_records.append(rec)

    print(f"New records to insert: {len(new_records)}")
    print(f"Skipped: {skipped_dup} duplicates, {skipped_no_id} no identifier")
    print(f"Inserting in batches of 100...")

    batch_size = 100
    total_inserted = 0
    errors = []

    for i in range(0, len(new_records), batch_size):
        batch = new_records[i:i + batch_size]
        batch_num = i // batch_size + 1
        ok, result = post_batch(batch)
        if ok:
            total_inserted += len(batch)
            print(f"  Batch {batch_num}: {len(batch)} OK (total: {total_inserted})")
        else:
            print(f"  Batch {batch_num}: FAILED - {result}")
            for j, rec in enumerate(batch):
                ok2, result2 = post_batch([rec])
                if ok2:
                    total_inserted += 1
                else:
                    print(f"    {rec.get('full_name','?')} ({rec.get('email','?')}): {result2[:200]}")
                    errors.append((rec.get('full_name'), result2))

    print(f"\nDone. Inserted: {total_inserted}/{len(new_records)}")
    if errors:
        print(f"Errors: {len(errors)}")


if __name__ == '__main__':
    main()
