"""CLI Utility for batch importing educational playlists or video series."""
import os
import sys
import argparse
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
import database
from domains.video_library.batch_importer import BatchImporter, BatchIngestRequest


def main():
    parser = argparse.ArgumentParser(description="Batch Import Educational YouTube Lectures")
    parser.add_argument("--channel", required=True, help="Channel ID (e.g. pw-foundation-hi, magnet-brains-hi)")
    parser.add_argument("--language", default="Hindi", help="Primary language")
    parser.add_argument("--subject", default="Mathematics", help="Academic subject")
    parser.add_argument("--chapter", default="General", help="Default chapter")
    parser.add_argument("--grade", default="10", help="Target grade (e.g. 10, 11, 12)")
    parser.add_argument("--board", default="CBSE", help="Curriculum board")
    parser.add_argument("--urls", nargs="+", required=True, help="YouTube URLs or Video IDs")
    args = parser.parse_args()

    database.init_db()
    req = BatchIngestRequest(
        channel_id=args.channel,
        language=args.language,
        subject=args.subject,
        default_chapter=args.chapter,
        grade=args.grade,
        board=args.board,
        video_urls=args.urls
    )

    print(f"Starting batch import of {len(args.urls)} videos for channel {args.channel}...")
    res = BatchImporter.execute_batch_import(req, delay_seconds=0.2)
    print(f"Batch Import Result: Job ID={res.job_id}, Status={res.status}")
    print(f"  Total: {res.total_items} | Verified: {res.verified_items} | Errors: {res.error_count}")
    for item in res.ingested_lectures:
        print(f"  + [{item['youtube_video_id']}] {item['original_title']} -> {item['chapter']}")


if __name__ == "__main__":
    main()
