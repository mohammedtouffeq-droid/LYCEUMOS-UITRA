"""CLI Utility for executing periodic catalog availability health check."""
import os
import sys
import argparse

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
import database
from domains.video_library.health_check import CatalogHealthCheckWorker


def main():
    parser = argparse.ArgumentParser(description="Sweep Catalog Lectures and Check Live YouTube Availability")
    parser.add_argument("--limit", type=int, default=None, help="Max number of videos to audit")
    args = parser.parse_args()

    database.init_db()
    print("Initiating automated catalog health-check sweep...")
    res = CatalogHealthCheckWorker.run_health_check(limit=args.limit, delay_seconds=0.1)
    print(f"Health-Check Finished: Job ID={res.job_id}")
    print(f"  Total Checked: {res.total_checked}")
    print(f"  Healthy / Playable: {res.healthy_count}")
    print(f"  Broken / Unavailable: {res.broken_count}")
    if res.broken_lectures:
        print("\nBroken / Unavailable Lectures Flagged:")
        for b in res.broken_lectures:
            print(f"  - [{b['youtube_video_id']}] {b['original_title']} (ID: {b['id']})")


if __name__ == "__main__":
    main()
