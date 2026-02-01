#!/usr/bin/env python3
"""Load job requisitions via Supabase REST API."""

import csv
import json
import re
import sys
import urllib.request
import urllib.error

BASE_DIR = "/Users/avi/Library/CloudStorage/GoogleDrive-avi@airful.io/Shared drives/Airful Operations/Coda data dump/Internal/AF-Staffing"
CSV_PATH = f"{BASE_DIR}/master/2026-01-28-af-master-demand-tracker.csv"

SUPABASE_URL = "https://uswxeoeodqyplxtchghh.supabase.co"
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVzd3hlb2VvZHF5cGx4dGNoZ2hoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODU2MzksImV4cCI6MjA3MzM2MTYzOX0.itiOfDlaKUjs2ql06_xgtgLcgiUG17dtRV7-VF45rqk"
ORG_ID = "a323a968-850a-4ad6-8b25-a37692201ad9"

# Complete client map (lowercase -> UUID)
CLIENT_MAP = {
    "airful": "b577fd21-015f-4522-a61f-34632962da5e",
    "avalon meta": "95e0563a-a639-4d4a-8882-88ef72376029",
    "bandhu": "24a3f79a-225e-4f1d-a302-a3618874c2c2",
    "cogent": "2a61cb66-bb18-4dea-a7ce-c2dbf108eaf2",
    "cohere": "35db8bf3-be6c-4836-8a6c-60d99fa9e854",
    "coherent": "40754daa-884b-4501-9e5a-7ec117308c5e",
    "contractor plus": "b4fcfa00-096d-43c1-8b29-a1298179c763",
    "geektrust": "791357dc-eb30-453d-957c-17ba9765712d",
    "gitstart": "ece6fdc4-421a-4243-93a9-cd19e30603c5",
    "green lantern": "16750645-02c3-4ebc-8274-f335a006b9d3",
    "le roma gardenia": "39ebb469-e5dd-479b-908b-2c5dfdda2f2e",
    "medical booking": "29422b32-0658-416d-b91b-a6b51836adcb",
    "orange cells": "c2a2ba57-f7e0-41b9-bfba-f0dc67b26c22",
    "orbit": "6b052239-fd41-4f68-bfa6-e53bd5b44682",
    "propfolio": "8125b7e4-4120-41fe-a4e0-6cd9226ed7f2",
    "symentix": "0931ee0b-245c-4fc7-908a-d5e77cf22f5b",
    "tankerwala": "f034e53b-d052-40d9-83ed-e5c85f0a03fa",
    "tempest house": "de235afe-68b9-4adc-aff2-c8aab2b1524a",
    "tifton partners": "87c22eaa-fbf2-4195-820f-8621fac73ee4",
    "uspl airlabs": "1fd33c13-00c5-4ed9-a2c8-54bc87bd4d02",
    "witcorp": "9e015a32-fe81-4acf-8edf-4d446310f89f",
    "xotic": "da5fd6be-8a29-478f-80cf-329b9e2f021b",
    "your nft hub": "fa076bb0-312a-41a7-a3c1-41f1fd2c2e75",
    "concentrix": "1da4eec2-0d4d-4873-b73c-5fcf522803ad",
    "24/7": "8b6a69f1-4d9b-4a71-8ef7-92d4bf28fcb8",
    "borgdirect": "f8a1fefe-4d96-4944-87a0-366bde9d83eb",
    "cognizech": "4003a560-164b-417e-85f5-cc9d9627c8c2",
    "cyringe": "4b6de12d-3ddd-4157-9256-97410433bc68",
    "geoship": "0b48a4c0-9cb7-4bee-9838-3b9a4d03900f",
    "hrbps": "7d0bbfd5-3966-407a-b731-ca6bec375aba",
    "hexaware": "ca137033-f288-47a3-b985-1543699b9328",
    "humanli ai": "fff917d6-109a-4d58-b87e-24be370eef80",
    "kaya": "e6aa4cd3-48b3-452c-8320-410807381730",
    "neurosensum": "72ea0b1d-fdc2-4a8f-8c28-0ab65a29aad0",
    "new zeel": "7d85fe31-7f3c-4044-bab4-eab0825d138b",
    "shaye": "db2d3b78-4202-43e6-84f4-9ef17a2ada0b",
    "sterlinginn": "22d2beb8-80fe-4994-9687-fb285e6024b7",
    "tech mahindra": "485a14cb-c0f7-4563-8bd8-392dc8f5e01e",
    "the housekraft": "c8e8e6bd-e4bf-40c3-9b66-728e904d5ad1",
    "triumph world school": "d59273da-a0e6-4f05-82ed-094f931898b5",
    "vertex": "5d15bd7d-e91a-476f-b993-8ea6e7434db7",
    "village capital": "283301f8-c1c3-464f-963d-5afc19d28d69",
    # Aliases
    "contractorplus": "b4fcfa00-096d-43c1-8b29-a1298179c763",
    "tiftonpartners": "87c22eaa-fbf2-4195-820f-8621fac73ee4",
    "nft hub": "fa076bb0-312a-41a7-a3c1-41f1fd2c2e75",
    "cogent hub": "2a61cb66-bb18-4dea-a7ce-c2dbf108eaf2",
}

END_USER_MAP = {
    "airful": "c2c9a252-7fcb-4d4d-8d00-37a445edc0f3",
    "aisthetic": "bab8c51e-c7c0-46e2-a25b-568756ab4d49",
    "alfahive": "f610bb22-f7df-4727-8647-f045fe2b2101",
    "ascent hr": "5be6e0ea-afee-4268-bc2a-fc2e3eeecf73",
    "axi": "365cb653-0bc5-4065-ad8a-85eca121e575",
    "bigbasket": "bb67d1b0-ccfb-4196-9602-8ef06c141032",
    "cloud kinetics": "10510adc-a087-4da6-87c5-ed29f923eafc",
    "coffeebeans": "bca24065-2fc5-409a-b558-9332cca056c9",
    "cogent hub": "0abfcff2-02b8-4f05-9bf6-36727471aecf",
    "concentrix": "10fd5923-f923-4f6b-bec6-92238ea8feff",
    "contractor +": "9bcc5996-424f-441c-95c0-4a1b1934e420",
    "creditvidya": "5a7167aa-8fbf-4db5-9299-0733cd3a8479",
    "cyringe": "adc28ad4-39ee-46e0-b1fa-0d3e25edd592",
    "digital east": "3611d840-2749-4f34-9701-82178fb4c7f8",
    "doppelio": "8964e3da-a8e3-48fc-a41f-24739a8e8e48",
    "equal experts": "40c46e2e-4739-4afc-b7a0-69a4bf75ad56",
    "experion": "49b12a82-0b52-4812-904e-bcdd94ac2874",
    "geoship": "dc8f069d-b827-43e9-87f8-967938d37015",
    "gkm it": "4075bbcc-8835-45df-a947-62374bc13176",
    "glomopay software pvt ltd": "8ac1c71f-79ef-4653-aac9-0ef18489f298",
    "hexaware": "8e56ea29-8b71-4198-8cb1-c3917076cbce",
    "hire up": "063928b3-b272-4b2e-9a31-bcc75a780b6c",
    "humanli ai": "5d094dc5-3f1d-447e-890a-20f3172570c7",
    "idfc": "51a1a489-e74e-4aef-b9e9-f04c24f79bb1",
    "intentwise": "45bd3c47-59ce-4c25-84ed-43cc457a6674",
    "karomi technologies pvt ltd": "ec1d2b89-5db2-4023-8ef6-c0fb978a70d8",
    "kaya": "95d3f714-2c62-4186-9bb5-703df6955eac",
    "le roma gardenia": "d5ccf969-b841-4f51-8c09-a7632c62ba6b",
    "logixhealth": "e6db3d19-8126-4ffb-a3b1-2c3b7a3405a6",
    "new zeel": "e815af06-b3a1-4384-968a-14871e2c2c07",
    "nuchange": "68e647a8-a6b7-49df-b5ab-2f922c1603eb",
    "pharmarack": "dc1e2b29-1fd4-47ad-a4ac-6450d2cf7786",
    "rewards 360": "2d0a899f-7855-468d-8628-577714def0d8",
    "samanvay": "132b806b-55ce-4b59-9818-32f1c7003045",
    "scripbox": "b6d02925-86b1-4262-ac2f-2f52f441b7fd",
    "shaye": "97a09316-a67b-440d-ba46-f0d4af194d0d",
    "siemens": "6edcbb18-b462-4938-98d1-bb449e742d9a",
    "sitero clinical project": "0cf1f312-1f2a-45c6-8164-c0eb7fdb3a76",
    "smytten": "b071eef4-410f-4477-8027-232aa6c8ddf7",
    "sterlinginn": "d7441abe-a41c-4d1d-ac94-85c6dfb24f57",
    "survey sensum": "868f2bf4-9197-423f-80f6-46d4cbc87f59",
    "surya digital": "14bcc1de-b2a5-4b2e-9bd4-ef391a8c6e91",
    "takeoff": "0e879081-6b24-4896-aeba-f1bce282ffc9",
    "target": "a805c2e5-572b-417c-8f4c-96eea48ca87d",
    "technogise": "f6069a03-ca26-459a-ac49-1af616e8e5ce",
    "tesco": "8082c442-2d67-47a4-a62a-e0a566b048c9",
    "the housekraft": "b7c4e50b-5c59-47a7-afcf-dac39c625c0c",
    "thoughtworks": "2452c275-77dd-4624-b10c-6b1cd9f6e8c4",
    "travelopia": "83b30e98-bfac-432f-b997-74438007c068",
    "triumph school": "c66b4a17-82a0-42b6-8473-259055fad7ef",
    "unitel direct": "f65e5a49-4e2b-49ed-a901-697579c4eab7",
    "ventra health": "a54fb14d-603c-4c3d-9028-b0540d9ec560",
    "village capital": "76b96c9a-94f9-412f-981f-a52687283d54",
    "vivpro ai": "c69f1fa1-4827-4c88-8cb8-7b49a6f28189",
    "xseed": "c1b194cf-cef6-4a35-b7b6-6ea3fc0e3f23",
    "zeel rainwear": "c0741a71-6c38-4798-8198-f7f896993a87",
    "zensar": "2f909a18-01c1-4c1f-ac69-4553dff963e3",
}

STATUS_MAP = {
    "awaiting candidate feedback": "0cbb427a-38ec-48dc-8151-b03f8534b799",
    "awaiting client calibration": "0a1bc78e-b135-474a-a04e-ddb32fa561c9",
    "cancelled": "b6a02148-d81d-426a-ab0b-3fa0997d7ea4",
    "closed": "a619fafb-ca96-4c2e-b2fa-30e8f60a15bc",
    "gone cold": "9f23e211-f3aa-4d8a-aaf5-131307e90da7",
    "in internal calibration": "d11593a5-a5ab-4333-a432-040f42ed4d3f",
    "lost": "830d40b8-e0f3-433e-bb42-3a58951b4d4e",
    "needs sourcing push": "19681fe4-a5b1-482a-8886-628c6b94d848",
    "new": "fcca5c45-c4c0-4a4c-a948-5c8729a6dfe2",
    "offer probable": "81c2a6e9-7455-44c2-9d99-d9794cd49b3d",
    "paused": "a346d369-4b9c-46c6-9c0d-5c2b07718275",
    "position on hold": "5b5b2e16-94f1-4711-9331-4e8de6c2e23f",
    "sourcing": "7c0ee8a9-1430-44b4-8456-cb1fc7ff6cf1",
}


def lookup_client(name):
    if not name:
        return None
    key = name.strip().lower()
    return CLIENT_MAP.get(key)


def lookup_end_user(name):
    if not name:
        return None
    key = name.strip().lower()
    return END_USER_MAP.get(key)


def lookup_status(name):
    if not name:
        return None
    key = name.strip().lower()
    return STATUS_MAP.get(key)


def parse_numeric(val):
    if not val or not val.strip():
        return None
    cleaned = re.sub(r'[₹$,\s]', '', val.strip())
    match = re.search(r'[\d.]+', cleaned)
    if match:
        try:
            n = float(match.group())
            if n > 999999999:
                return None
            return n
        except ValueError:
            return None
    return None


def parse_int(val):
    if not val or not val.strip():
        return None
    try:
        return int(float(val.strip()))
    except (ValueError, TypeError):
        return None


def parse_date(val):
    if not val or not val.strip():
        return None
    match = re.match(r'(\d{4}-\d{2}-\d{2})', val.strip())
    if match:
        return match.group(1)
    return None


def parse_timestamp(val):
    if not val or not val.strip():
        return None
    val = val.strip()
    if re.match(r'\d{4}-\d{2}-\d{2}T', val):
        return val
    return None


def strip_markdown(s):
    if not s:
        return s
    return re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', s)


def clean_str(s):
    if not s or not s.strip():
        return None
    return strip_markdown(s.strip())


def post_batch(records, batch_num):
    """POST a batch of records to Supabase REST API."""
    url = f"{SUPABASE_URL}/rest/v1/job_requisitions"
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
    rows = []
    with open(CSV_PATH, 'r') as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)

    print(f"Parsed {len(rows)} rows from demand tracker CSV")

    records = []
    seen_jr = set()
    skipped = 0

    for row in rows:
        jr_number = row.get('JR Number', '').strip()
        if not jr_number:
            skipped += 1
            continue

        if jr_number.lower() in seen_jr:
            skipped += 1
            continue
        seen_jr.add(jr_number.lower())

        # FK lookups
        client_id = lookup_client(row.get('AF Staffing Clientele', ''))
        end_user_id = lookup_end_user(row.get('End User', ''))
        status_id = lookup_status(row.get('JR Status', ''))

        # Parse fields
        min_exp = parse_numeric(row.get('Min. Yrs. of Exp.', ''))
        if min_exp and min_exp > 99:
            min_exp = None

        num_positions = parse_int(row.get('No. of Open Positions', ''))
        priority = parse_int(row.get('Priority', ''))
        if priority and priority > 10:
            priority = None

        rev_impact = parse_numeric(row.get('Rev. Impact', ''))
        est_rev_candidate = parse_numeric(row.get('Est. Rev/Candidate', ''))
        est_total_rev = parse_numeric(row.get('Est. Total Rev.', ''))

        share_val = row.get('Share with partners', '').strip().lower()
        share_with_partners = True if share_val in ('true', 'yes', '1') else (False if share_val in ('false', 'no', '0') else None)

        target_closure = parse_date(row.get('Target Closure Date', ''))
        actual_closure = parse_date(row.get('Actual Closure Date', ''))
        created_at = parse_timestamp(row.get('Created on', ''))
        updated_at = parse_timestamp(row.get('Modified on', ''))

        record = {
            "organization_id": ORG_ID,
            "jr_number": jr_number,
            "client_id": client_id,
            "end_user_client_id": end_user_id,
            "position_name_text": clean_str(row.get('Position Name', '')),
            "status_id": status_id,
            "min_years_exp": min_exp,
            "comp_range": clean_str(row.get('Comp. Range', '')),
            "num_open_positions": num_positions,
            "preferred_cities": clean_str(row.get('Preferred City', '')),
            "preferred_countries": clean_str(row.get('Preferred Countries', '')),
            "priority": priority,
            "engagement_type": clean_str(row.get('Engagement Type', '')),
            "nature_of_work": clean_str(row.get('Nature of work', '')),
            "mandatory_technologies": clean_str(row.get('Mandatory Technologies/Tools', '')),
            "optional_technologies": clean_str(row.get('Optional Technologies/Tools', '')),
            "mandatory_skills": clean_str(row.get('Mandatory skills', '')),
            "jd_details": clean_str(row.get('JD & Role Details', '')),
            "search_strategy": clean_str(row.get('Search Strategy', '')),
            "hiring_industry_type": clean_str(row.get('Hiring Industry Type', '')),
            "jr_journal": clean_str(row.get("JR's Journal", '')),
            "cnx_requisition_id": clean_str(row.get('CNX Requisition ID', '')),
            "cnx_comp_grade": clean_str(row.get('CNX Comp Grade', '')),
            "cnx_job_function": clean_str(row.get('CNX Job Function', '')),
            "cnx_process": clean_str(row.get('Process', '')),
            "cnx_vertical": clean_str(row.get('CNX Vertical', '')),
            "cnx_entity": clean_str(row.get('CNX Entity', '')),
            "cnx_workday_link": clean_str(row.get('CNX Workday Application Link', '')),
            "cnx_amcat_link": clean_str(row.get('CNX AMCAT link', '')),
            "revenue_impact": rev_impact,
            "est_revenue_per_candidate": est_rev_candidate,
            "est_total_revenue": est_total_rev,
            "naukri_post_status": clean_str(row.get('Naukri Job Post Status', '')),
            "naukri_post_link": clean_str(row.get('Naukri Job Post Link', '')),
            "linkedin_post_status": clean_str(row.get('LinkedIn Job Post Status', '')),
            "linkedin_post_link": clean_str(row.get('Linked Job Post Link', '')),
            "foundit_post_status": clean_str(row.get('Foundit Job Post Status', '')),
            "foundit_post_link": clean_str(row.get('FoundIt Job Post Link', '')),
            "share_with_partners": share_with_partners,
            "target_closure_date": target_closure,
            "actual_closure_date": actual_closure,
            "created_at": created_at or "2026-01-28T00:00:00+05:30",
            "updated_at": updated_at or "2026-01-28T00:00:00+05:30",
        }
        records.append(record)

    print(f"Prepared {len(records)} records ({skipped} skipped)")
    print(f"Inserting in batches of 50...")

    batch_size = 50
    total_inserted = 0
    errors = []

    for i in range(0, len(records), batch_size):
        batch = records[i:i + batch_size]
        batch_num = i // batch_size + 1
        ok, result = post_batch(batch, batch_num)
        if ok:
            total_inserted += len(batch)
            print(f"  Batch {batch_num}: {len(batch)} records OK (total: {total_inserted})")
        else:
            print(f"  Batch {batch_num}: FAILED - {result}")
            errors.append((batch_num, result, batch))
            # Try one-by-one for failed batch
            for j, rec in enumerate(batch):
                ok2, result2 = post_batch([rec], f"{batch_num}.{j}")
                if ok2:
                    total_inserted += 1
                else:
                    print(f"    Row {i+j} (JR: {rec['jr_number']}): {result2[:200]}")
                    errors.append((f"{batch_num}.{j}", result2, rec))

    print(f"\nDone. Inserted: {total_inserted}/{len(records)}")
    if errors:
        print(f"Errors: {len(errors)}")


if __name__ == '__main__':
    main()
