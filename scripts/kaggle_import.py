"""
scripts/kaggle_import.py
One-time script to import Kaggle placement dataset into Supabase.

Usage:
  pip install pandas supabase python-dotenv kaggle
  kaggle datasets download -d benroshan/factors-affecting-campus-placement -p ./data --unzip
  python scripts/kaggle_import.py
"""

import os
import sys
import pandas as pd
from supabase import create_client, Client
from dotenv import load_dotenv

# Load env from project root
load_dotenv(os.path.join(os.path.dirname(__file__), '../.env.local'))

SUPABASE_URL = os.environ.get('NEXT_PUBLIC_SUPABASE_URL')
SUPABASE_KEY = os.environ.get('SUPABASE_SERVICE_ROLE_KEY')
CSV_PATH = os.path.join(os.path.dirname(__file__), '../data/Placement_Data_Full_Class.csv')

if not SUPABASE_URL or not SUPABASE_KEY:
    print("ERROR: Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local")
    sys.exit(1)

if not os.path.exists(CSV_PATH):
    print(f"ERROR: CSV not found at {CSV_PATH}")
    print("Run: kaggle datasets download -d benroshan/factors-affecting-campus-placement -p ./data --unzip")
    sys.exit(1)

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


def clean_row(row: dict) -> dict:
    def safe_float(val):
        try:
            return float(val) if val and str(val).strip() not in ('', 'nan') else None
        except (ValueError, TypeError):
            return None

    return {
        'gender':              str(row.get('gender', '')).strip().upper()[:1] or None,
        'ssc_percentage':      safe_float(row.get('ssc_p')),
        'ssc_board':           str(row.get('ssc_b', '')).strip() or None,
        'hsc_percentage':      safe_float(row.get('hsc_p')),
        'hsc_board':           str(row.get('hsc_b', '')).strip() or None,
        'hsc_subject':         str(row.get('hsc_s', '')).strip() or None,
        'degree_percentage':   safe_float(row.get('degree_p')),
        'undergrad_degree':    str(row.get('degree_t', '')).strip() or None,
        'work_experience':     str(row.get('workex', 'No')).strip().lower() == 'yes',
        'emp_test_percentage': safe_float(row.get('etest_p')),
        'specialization':      str(row.get('specialisation', '')).strip() or None,
        'mba_percentage':      safe_float(row.get('mba_p')),
        'status':              str(row.get('status', '')).strip() or None,
        'salary':              safe_float(row.get('salary')),
    }


def main():
    df = pd.read_csv(CSV_PATH)
    print(f"✅ Loaded {len(df)} rows from CSV")

    records = [clean_row(row) for row in df.to_dict(orient='records')]

    # Check if already seeded
    result = supabase.table('placements').select('id', count='exact').execute()
    if result.count and result.count > 0:
        print(f"⚠️  Table already has {result.count} rows. Skipping import.")
        print("   To re-import, first run: DELETE FROM placements; in Supabase SQL editor")
        return

    # Batch insert in chunks of 50
    chunk_size = 50
    total_inserted = 0
    for i in range(0, len(records), chunk_size):
        chunk = records[i:i + chunk_size]
        supabase.table('placements').insert(chunk).execute()
        total_inserted += len(chunk)
        print(f"  Inserted rows {i + 1}–{total_inserted}")

    print(f"\n🎉 Import complete! {total_inserted} placement records added to Supabase.")


if __name__ == '__main__':
    main()
