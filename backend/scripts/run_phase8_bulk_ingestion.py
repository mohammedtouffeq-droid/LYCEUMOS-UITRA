"""Lyceum Video Lecture Library: Phase 8 Master Bulk Ingestion Pipeline.

Executes bulk discovery, live oEmbed verification, exact title preservation,
playlist registration, and academic curriculum taxonomy mapping.

Zero hallucination: only authentic YouTube videos retrieved from verified channels.
"""
from __future__ import annotations
import sys
import os
import json
import time
from typing import Dict, Any, List

sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

import database
from domains.video_library.batch_importer import BatchImporter, BatchIngestRequest

# Master Ingestion Manifest
MANIFEST = [
    # 1. CBSE Class 6 Mathematics (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "default_chapter": "Ganita Prakash",
        "board": "CBSE",
        "grade": "6",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhXtzCDZyMgSOfiF7UfFbDbI",
        "default_tags": ["CBSE", "Class 6", "Mathematics", "Ganita Prakash", "NCERT"]
    },
    # 2. CBSE Class 7 Mathematics (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "default_chapter": "Ganita Prakash",
        "board": "CBSE",
        "grade": "7",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhXx3UvkVuBRfw9i-LqVCRjg",
        "default_tags": ["CBSE", "Class 7", "Mathematics", "Ganita Prakash", "NCERT"]
    },
    # 3. CBSE Class 8 Mathematics (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "default_chapter": "Ganita Prakash",
        "board": "CBSE",
        "grade": "8",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhVylYe3R4C-Rawvy9kqeAgr",
        "default_tags": ["CBSE", "Class 8", "Mathematics", "Ganita Prakash", "NCERT"]
    },
    # 4. CBSE Class 8 Social Science (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Social Science",
        "default_chapter": "Exploring Society India and Beyond",
        "board": "CBSE",
        "grade": "8",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhX1yVObiu0oBLu6u3Q7Ueo-",
        "default_tags": ["CBSE", "Class 8", "Social Science", "History", "Geography"]
    },
    # 5. CBSE Class 9 Mathematics (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "default_chapter": "Ganita Manjari",
        "board": "CBSE",
        "grade": "9",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhVQXzaqvepVOIo6qaBktSts",
        "default_tags": ["CBSE", "Class 9", "Mathematics", "Ganita Manjari", "NCERT"]
    },
    # 6. CBSE Class 9 Science (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Science",
        "default_chapter": "Exploration",
        "board": "CBSE",
        "grade": "9",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhWYsg90ByY5256bcotkWMQi",
        "default_tags": ["CBSE", "Class 9", "Science", "Physics", "Chemistry", "Biology"]
    },
    # 7. CBSE Class 9 English (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "English",
        "default_chapter": "Kaveri Book",
        "board": "CBSE",
        "grade": "9",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhWrMnZNTVc2a9x9lqxiW1QA",
        "default_tags": ["CBSE", "Class 9", "English", "Literature", "Grammar"]
    },
    # 8. CBSE Class 11 Business Studies (Fulfills Priority 3)
    {
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Business Studies",
        "default_chapter": "Commerce & Business Organization",
        "board": "CBSE",
        "grade": "11",
        "playlist_url": "https://www.youtube.com/playlist?list=PLVLoWQFkZbhVft04cArkECKaukN_q2ErH",
        "default_tags": ["CBSE", "Class 11", "Business Studies", "Commerce"]
    },
    # 9. Python for Beginners (CodeWithHarry) (Fulfills Priority 8)
    {
        "channel_id": "codewithharry-hi",
        "language": "Hindi",
        "subject": "Python",
        "default_chapter": "Python Programming Complete Course",
        "board": "Technical Education",
        "grade": "College/Foundational",
        "playlist_url": "https://www.youtube.com/playlist?list=PLu0W_9lII9agwh1XjRt242xIpHhPT2llg",
        "default_tags": ["Python", "Programming", "CodeWithHarry", "100DaysOfCode"]
    },
    # 10. Sigma Web Development (CodeWithHarry) (Fulfills Priority 8)
    {
        "channel_id": "codewithharry-hi",
        "language": "Hindi",
        "subject": "Web Development",
        "default_chapter": "HTML, CSS & Full Stack Web Development",
        "board": "Technical Education",
        "grade": "College/Foundational",
        "playlist_url": "https://www.youtube.com/playlist?list=PLu0W_9lII9agq5TrH9XLIKQvv0iaF2X3w",
        "default_tags": ["Web Development", "HTML", "CSS", "JavaScript", "Frontend"]
    },
    # 11. Java & DSA Placement (Apna College) (Fulfills Priority 8)
    {
        "channel_id": "apna-college-hi",
        "language": "Hindi",
        "subject": "Java",
        "default_chapter": "Java Fundamentals & Data Structures",
        "board": "Technical Education",
        "grade": "College/Engineering",
        "playlist_url": "https://www.youtube.com/playlist?list=PLfqMhTWNBTe3LtFWcvwpqTkUSlB32kJop",
        "default_tags": ["Java", "DSA", "Data Structures", "Placement", "Apna College"]
    },
    # 12. Chai aur JavaScript (Chai aur Code) (Fulfills Priority 8)
    {
        "channel_id": "chai-aur-code-hi",
        "language": "Hindi",
        "subject": "JavaScript",
        "default_chapter": "JavaScript In-Depth Series",
        "board": "Technical Education",
        "grade": "College/Foundational",
        "playlist_url": "https://www.youtube.com/playlist?list=PLu71SKxNbfoBuX3f4EOACle2y-tRC5Q37",
        "default_tags": ["JavaScript", "Frontend", "Chai aur Code", "Web"]
    },
    # 13. Deep Learning & Neural Networks (3Blue1Brown - English) (Fulfills Priority 4 & 8)
    {
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Computer Science",
        "default_chapter": "Neural Networks & Deep Learning",
        "board": "Higher Education",
        "grade": "University/Graduate",
        "playlist_url": "https://www.youtube.com/playlist?list=PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi",
        "default_tags": ["Neural Networks", "Deep Learning", "AI", "Mathematics", "3Blue1Brown"]
    },
    # 14. Linear Algebra (3Blue1Brown - English) (Fulfills Priority 4)
    {
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Mathematics",
        "default_chapter": "Essence of Linear Algebra",
        "board": "Higher Education",
        "grade": "University",
        "playlist_url": "https://www.youtube.com/playlist?list=PLZHQObOWTQDPD3MizzM2xVFitgF8hE_ab",
        "default_tags": ["Linear Algebra", "Vectors", "Matrices", "3Blue1Brown"]
    },
    # 15. Python 3 Fundamentos (Curso em Vídeo - Portuguese) (Fulfills Priority 5)
    {
        "channel_id": "curso-em-video-pt",
        "language": "Portuguese",
        "subject": "Python",
        "default_chapter": "Fundamentos de Python 3",
        "board": "Technical Education",
        "grade": "Iniciante",
        "playlist_url": "https://www.youtube.com/playlist?list=PLHz_AreHm4dlKP6QQCekuIPky1CiwmdI6",
        "default_tags": ["Python", "Programação", "Curso em Vídeo", "Gustavo Guanabara"]
    },
    # 16. HTML5 in Arabic (Elzero Web School) (Fulfills Priority 5)
    {
        "channel_id": "elzero-web-school-ar",
        "language": "Arabic",
        "subject": "Web Development",
        "default_chapter": "HTML5 & Web Fundamentals",
        "board": "Technical Education",
        "grade": "Foundational",
        "playlist_url": "https://www.youtube.com/playlist?list=PLDoPjvoNmBAw_t_XWUFbBX-c9MafPk9ji",
        "default_tags": ["HTML", "Web Development", "Elzero", "Arabic"]
    }
]

def run_bulk_ingestion():
    print("=" * 65)
    print("LYCEUM VIDEO LECTURE LIBRARY: PHASE 8 BULK INGESTION RUNNER")
    print("=" * 65)
    print(f"Total Course Playlists in Manifest: {len(MANIFEST)}")
    
    total_discovered = 0
    total_ingested = 0
    total_errors = 0
    start_time = time.time()
    
    for idx, item in enumerate(MANIFEST, 1):
        print(f"\n[{idx}/{len(MANIFEST)}] Processing: {item['subject']} ({item['language']}) - Grade: {item['grade']}")
        print(f"  Channel: {item['channel_id']}")
        print(f"  Playlist: {item['playlist_url']}")
        
        req = BatchIngestRequest(
            channel_id=item["channel_id"],
            language=item["language"],
            subject=item["subject"],
            default_chapter=item["default_chapter"],
            board=item.get("board", "CBSE"),
            grade=item.get("grade"),
            playlist_url=item["playlist_url"],
            default_tags=item.get("default_tags", [])
        )
        
        try:
            res = BatchImporter.execute_batch_import(req, delay_seconds=0.1)
            print(f"  Result: {res.status.upper()} | Discovered: {res.total_items} | Verified: {res.verified_items} | Errors: {res.error_count}")
            total_discovered += res.total_items
            total_ingested += res.verified_items
            total_errors += res.error_count
        except Exception as e:
            print(f"  [ERROR] Ingestion job failed: {e}")
            total_errors += 1
            
    elapsed = time.time() - start_time
    print("\n" + "=" * 65)
    print("BULK INGESTION JOB BATCH COMPLETED")
    print("=" * 65)
    print(f"Total Videos Discovered : {total_discovered}")
    print(f"Total Videos Verified   : {total_ingested}")
    print(f"Total Errors/Skipped    : {total_errors}")
    print(f"Execution Time          : {elapsed:.2f} seconds")
    print("=" * 65)

if __name__ == "__main__":
    run_bulk_ingestion()
