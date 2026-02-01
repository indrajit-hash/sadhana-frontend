#!/usr/bin/env python3
"""Parse demand tracker CSV and generate SQL for job_requisitions inserts."""

import csv
import json
import re
import sys

BASE_DIR = "/Users/avi/Library/CloudStorage/GoogleDrive-avi@airful.io/Shared drives/Airful Operations/Coda data dump/Internal/AF-Staffing"
CSV_PATH = f"{BASE_DIR}/master/2026-01-28-af-master-demand-tracker.csv"

ORG_ID = "a323a968-850a-4ad6-8b25-a37692201ad9"

# Client name -> DB ID mapping (from DB query)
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
    # New clients added to DB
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
    # Fuzzy aliases from CSV
    "contractorplus": "b4fcfa00-096d-43c1-8b29-a1298179c763",
    "tiftonpartners": "87c22eaa-fbf2-4195-820f-8621fac73ee4",
    "nft hub": "fa076bb0-312a-41a7-a3c1-41f1fd2c2e75",
    "cogent hub": "2a61cb66-bb18-4dea-a7ce-c2dbf108eaf2",
}

# End-user client name -> DB ID mapping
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

# Demand status name -> DB ID mapping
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

# Extra client aliases (CSV name -> lookup key for CLIENT_MAP)
CLIENT_ALIASES = {
    "contractorplus": "contractor plus",
    "tiftonpartners": "tifton partners",
    "nft hub": "your nft hub",
    "cogent hub": "cogent",
}


def lookup_client(name):
    if not name:
        return None
    key = name.strip().lower()
    # Direct match
    if key in CLIENT_MAP and CLIENT_MAP[key]:
        return CLIENT_MAP[key]
    # Alias
    if key in CLIENT_ALIASES:
        alias = CLIENT_ALIASES[key]
        if alias and alias in CLIENT_MAP:
            return CLIENT_MAP[alias]
    # Partial match
    for db_key, db_id in CLIENT_MAP.items():
        if db_id and (key in db_key or db_key in key):
            return db_id
    return None


def lookup_end_user(name):
    if not name:
        return None
    key = name.strip().lower()
    if key in END_USER_MAP:
        return END_USER_MAP[key]
    return None


def lookup_status(name):
    if not name:
        return None
    key = name.strip().lower()
    if key in STATUS_MAP:
        return STATUS_MAP[key]
    return None


def esc(s):
    """Escape single quotes for SQL."""
    if s is None:
        return None
    return s.replace("'", "''").replace("\\", "\\\\")


def parse_numeric(val):
    """Parse a numeric string, returning None if invalid."""
    if not val or not val.strip():
        return None
    # Remove currency symbols, commas
    cleaned = re.sub(r'[₹$,\s]', '', val.strip())
    # Try to extract number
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
    """Parse ISO datetime to date string."""
    if not val or not val.strip():
        return None
    val = val.strip()
    # ISO format: 2026-01-23T10:39:44.261+05:00
    match = re.match(r'(\d{4}-\d{2}-\d{2})', val)
    if match:
        return match.group(1)
    return None


def parse_timestamp(val):
    """Parse ISO datetime to timestamp string."""
    if not val or not val.strip():
        return None
    val = val.strip()
    if re.match(r'\d{4}-\d{2}-\d{2}T', val):
        return val
    return None


def strip_markdown(s):
    """Remove markdown link formatting."""
    if not s:
        return s
    return re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', s)


def sql_val(val, quote=True):
    """Return SQL representation of a value."""
    if val is None:
        return 'NULL'
    if isinstance(val, bool):
        return 'TRUE' if val else 'FALSE'
    if isinstance(val, (int, float)):
        return str(val)
    if quote:
        return f"'{esc(str(val))}'"
    return str(val)


def main():
    rows = []
    with open(CSV_PATH, 'r') as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)

    print(f"-- Parsed {len(rows)} job requisitions from demand tracker")
    print(f"-- Generating INSERT statements...")
    print()

    # Track missing lookups
    missing_clients = set()
    missing_end_users = set()
    missing_statuses = set()
    skipped = 0

    inserts = []
    seen_jr = set()

    for row in rows:
        jr_number = row.get('JR Number', '').strip()
        if not jr_number:
            skipped += 1
            continue

        # Deduplicate on JR number
        if jr_number.lower() in seen_jr:
            skipped += 1
            continue
        seen_jr.add(jr_number.lower())

        # FK lookups
        client_name = row.get('AF Staffing Clientele', '').strip()
        client_id = lookup_client(client_name)
        if client_name and not client_id:
            missing_clients.add(client_name)

        end_user_name = row.get('End User', '').strip()
        end_user_id = lookup_end_user(end_user_name)
        if end_user_name and not end_user_id:
            missing_end_users.add(end_user_name)

        status_name = row.get('JR Status', '').strip()
        status_id = lookup_status(status_name)
        if status_name and not status_id:
            missing_statuses.add(status_name)

        # Parse fields
        min_exp = parse_numeric(row.get('Min. Yrs. of Exp.', ''))
        if min_exp and min_exp > 99:
            min_exp = None

        comp_range = row.get('Comp. Range', '').strip() or None
        num_positions = parse_int(row.get('No. of Open Positions', ''))
        preferred_city = row.get('Preferred City', '').strip() or None
        preferred_countries = row.get('Preferred Countries', '').strip() or None
        priority = parse_int(row.get('Priority', ''))
        if priority and priority > 10:
            priority = None

        engagement_type = row.get('Engagement Type', '').strip() or None
        nature_of_work = row.get('Nature of work', '').strip() or None
        position_name_text = row.get('Position Name', '').strip() or None

        mandatory_tech = row.get('Mandatory Technologies/Tools', '').strip() or None
        optional_tech = row.get('Optional Technologies/Tools', '').strip() or None
        mandatory_skills = row.get('Mandatory skills', '').strip() or None

        jd_details = row.get('JD & Role Details', '').strip() or None
        search_strategy = row.get('Search Strategy', '').strip() or None
        hiring_industry = row.get('Hiring Industry Type', '').strip() or None
        jr_journal = row.get("JR's Journal", '').strip() or None

        # CNX fields
        cnx_req_id = row.get('CNX Requisition ID', '').strip() or None
        cnx_comp_grade = row.get('CNX Comp Grade', '').strip() or None
        cnx_job_function = row.get('CNX Job Function', '').strip() or None
        cnx_process = row.get('Process', '').strip() or None
        cnx_vertical = row.get('CNX Vertical', '').strip() or None
        cnx_entity = row.get('CNX Entity', '').strip() or None
        cnx_workday_link = row.get('CNX Workday Application Link', '').strip() or None
        cnx_amcat_link = row.get('CNX AMCAT link', '').strip() or None

        # Revenue fields
        rev_impact = parse_numeric(row.get('Rev. Impact', ''))
        est_rev_candidate = parse_numeric(row.get('Est. Rev/Candidate', ''))
        est_total_rev = parse_numeric(row.get('Est. Total Rev.', ''))

        # Job post fields
        naukri_status = row.get('Naukri Job Post Status', '').strip() or None
        naukri_link = strip_markdown(row.get('Naukri Job Post Link', '').strip()) or None
        linkedin_status = row.get('LinkedIn Job Post Status', '').strip() or None
        linkedin_link = strip_markdown(row.get('Linked Job Post Link', '').strip()) or None
        foundit_status = row.get('Foundit Job Post Status', '').strip() or None
        foundit_link = strip_markdown(row.get('FoundIt Job Post Link', '').strip()) or None

        # Share with partners
        share_val = row.get('Share with partners', '').strip().lower()
        share_with_partners = True if share_val in ('true', 'yes', '1') else (False if share_val in ('false', 'no', '0') else None)

        # Dates
        target_closure = parse_date(row.get('Target Closure Date', ''))
        actual_closure = parse_date(row.get('Actual Closure Date', ''))
        created_at = parse_timestamp(row.get('Created on', ''))
        updated_at = parse_timestamp(row.get('Modified on', ''))

        # Build insert
        cols = [
            'organization_id', 'jr_number', 'client_id', 'end_user_client_id',
            'position_name_text', 'status_id', 'min_years_exp', 'comp_range',
            'num_open_positions', 'preferred_cities', 'preferred_countries',
            'priority', 'engagement_type', 'nature_of_work',
            'mandatory_technologies', 'optional_technologies', 'mandatory_skills',
            'jd_details', 'search_strategy', 'hiring_industry_type', 'jr_journal',
            'cnx_requisition_id', 'cnx_comp_grade', 'cnx_job_function',
            'cnx_process', 'cnx_vertical', 'cnx_entity', 'cnx_workday_link',
            'cnx_amcat_link', 'revenue_impact', 'est_revenue_per_candidate',
            'est_total_revenue', 'naukri_post_status', 'naukri_post_link',
            'linkedin_post_status', 'linkedin_post_link',
            'foundit_post_status', 'foundit_post_link',
            'share_with_partners', 'target_closure_date', 'actual_closure_date',
            'created_at', 'updated_at'
        ]

        vals = [
            f"'{ORG_ID}'",  # organization_id
            sql_val(jr_number),
            sql_val(client_id) if client_id else 'NULL',
            sql_val(end_user_id) if end_user_id else 'NULL',
            sql_val(position_name_text),
            sql_val(status_id) if status_id else 'NULL',
            sql_val(min_exp, quote=False) if min_exp is not None else 'NULL',
            sql_val(comp_range),
            sql_val(num_positions, quote=False) if num_positions is not None else 'NULL',
            sql_val(preferred_city),
            sql_val(preferred_countries),
            sql_val(priority, quote=False) if priority is not None else 'NULL',
            sql_val(engagement_type),
            sql_val(nature_of_work),
            sql_val(mandatory_tech),
            sql_val(optional_tech),
            sql_val(mandatory_skills),
            sql_val(jd_details),
            sql_val(search_strategy),
            sql_val(hiring_industry),
            sql_val(jr_journal),
            sql_val(cnx_req_id),
            sql_val(cnx_comp_grade),
            sql_val(cnx_job_function),
            sql_val(cnx_process),
            sql_val(cnx_vertical),
            sql_val(cnx_entity),
            sql_val(cnx_workday_link),
            sql_val(cnx_amcat_link),
            sql_val(rev_impact, quote=False) if rev_impact is not None else 'NULL',
            sql_val(est_rev_candidate, quote=False) if est_rev_candidate is not None else 'NULL',
            sql_val(est_total_rev, quote=False) if est_total_rev is not None else 'NULL',
            sql_val(naukri_status),
            sql_val(naukri_link),
            sql_val(linkedin_status),
            sql_val(linkedin_link),
            sql_val(foundit_status),
            sql_val(foundit_link),
            sql_val(share_with_partners, quote=False) if share_with_partners is not None else 'NULL',
            f"'{target_closure}'" if target_closure else 'NULL',
            f"'{actual_closure}'" if actual_closure else 'NULL',
            f"'{created_at}'" if created_at else 'NOW()',
            f"'{updated_at}'" if updated_at else 'NOW()',
        ]

        inserts.append(f"INSERT INTO job_requisitions ({', '.join(cols)}) VALUES ({', '.join(vals)});")

    # Print missing lookups as comments
    if missing_clients:
        print(f"-- WARNING: {len(missing_clients)} client names not found in DB:")
        for c in sorted(missing_clients):
            print(f"--   [{c}]")
        print()

    if missing_end_users:
        print(f"-- WARNING: {len(missing_end_users)} end-user client names not found in DB:")
        for e in sorted(missing_end_users):
            print(f"--   [{e}]")
        print()

    if missing_statuses:
        print(f"-- WARNING: {len(missing_statuses)} demand status names not found in DB:")
        for s in sorted(missing_statuses):
            print(f"--   [{s}]")
        print()

    print(f"-- Total: {len(inserts)} inserts, {skipped} skipped (no JR number or duplicate)")
    print()

    # Output SQL
    for stmt in inserts:
        print(stmt)
        print()


if __name__ == '__main__':
    main()
