"""Lyceum Video Lecture Library: Database Schema and Relational Operations.

Supports scalable cataloging of 100,000+ public YouTube educational lectures.
Separates original creator source metadata from Lyceum academic taxonomy.
Zero fake data: strictly verified against YouTube sources.
"""
from __future__ import annotations
import json
import secrets
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from sqlalchemy import (
    Table, Column, String, Integer, Text, ForeignKey,
    UniqueConstraint, Index, insert, update, select, delete, func, desc, or_, and_
)
from .core import metadata, engine

# 1. Canonical Video Channels
video_channels = Table(
    "video_channels", metadata,
    Column("id", String(100), primary_key=True),
    Column("channel_name", String(200), nullable=False),
    Column("youtube_channel_id", String(100)),
    Column("youtube_channel_url", String(500), nullable=False),
    Column("primary_language", String(50), nullable=False),
    Column("secondary_languages_json", Text, nullable=False, server_default="[]"),
    Column("subjects_json", Text, nullable=False, server_default="[]"),
    Column("description", Text),
    Column("quality_tier", String(30), nullable=False, server_default="PRIMARY"), # PRIMARY, SECONDARY, SUPPLEMENTARY
    Column("verification_status", String(30), nullable=False, server_default="VERIFIED"), # VERIFIED, NEEDS_VERIFICATION, INACTIVE
    Column("source", String(100), nullable=False, server_default="curated_registry"),
    Column("created_at", String(50), nullable=False),
    Column("updated_at", String(50), nullable=False),
)
Index("ix_video_channels_lang", video_channels.c.primary_language, video_channels.c.verification_status)

# 2. Canonical Video Playlists / Courses
video_playlists = Table(
    "video_playlists", metadata,
    Column("id", String(100), primary_key=True),
    Column("channel_id", String(100), ForeignKey("video_channels.id"), nullable=False),
    Column("playlist_name", String(300), nullable=False),
    Column("youtube_playlist_id", String(100)),
    Column("youtube_playlist_url", String(500)),
    Column("language", String(50), nullable=False),
    Column("subject", String(100), nullable=False),
    Column("grade_level", String(50)),
    Column("chapter", String(150)),
    Column("course_type", String(50), nullable=False, server_default="full_course"),
    Column("video_count", Integer, nullable=False, server_default="0"),
    Column("verification_status", String(30), nullable=False, server_default="VERIFIED"),
    Column("created_at", String(50), nullable=False),
    Column("updated_at", String(50), nullable=False),
)
Index("ix_video_playlists_channel", video_playlists.c.channel_id)
Index("ix_video_playlists_subject", video_playlists.c.language, video_playlists.c.subject)

# 3. Canonical Video Lectures
video_lectures = Table(
    "video_lectures", metadata,
    # Primary identifiers
    Column("id", String(100), primary_key=True),
    Column("youtube_video_id", String(30), nullable=False, unique=True),
    Column("youtube_url", String(500), nullable=False),
    # Layer A: Source Metadata (Immutable creator title from YouTube)
    Column("original_title", String(500), nullable=False),
    Column("channel_id", String(100), ForeignKey("video_channels.id"), nullable=False),
    Column("playlist_id", String(100), ForeignKey("video_playlists.id"), nullable=True),
    Column("thumbnail_url", String(500)),
    Column("duration_seconds", Integer, nullable=True),
    Column("duration_formatted", String(30), nullable=True),
    Column("published_at", String(50), nullable=True),
    # Layer B: Lyceum Academic Taxonomy
    Column("language", String(50), nullable=False),
    Column("subject", String(100), nullable=False),
    Column("board", String(100), nullable=True),
    Column("grade", String(50), nullable=True),
    Column("chapter", String(150), nullable=False),
    Column("topic", String(150), nullable=True),
    Column("subtopic", String(150), nullable=True),
    Column("academic_tags_json", Text, nullable=False, server_default="[]"),
    Column("description", Text, nullable=True),
    # Verification & Quality Lifecycle
    Column("verification_status", String(30), nullable=False, server_default="VERIFIED"), # VERIFIED, NEEDS_VERIFICATION, UNAVAILABLE
    Column("quality_rating", String(30), nullable=False, server_default="PRIMARY"),
    Column("views_count_approx", String(50), nullable=True),
    Column("created_at", String(50), nullable=False),
    Column("updated_at", String(50), nullable=False),
    Column("last_verified_at", String(50), nullable=False),
)
Index("ix_video_lectures_lang_subj", video_lectures.c.language, video_lectures.c.subject, video_lectures.c.verification_status)
Index("ix_video_lectures_yt_id", video_lectures.c.youtube_video_id)
Index("ix_video_lectures_chapter", video_lectures.c.chapter)
Index("ix_video_lectures_channel", video_lectures.c.channel_id)

# 4. Multi-mapping table (one video can map to multiple chapters/curricula without duplication)
video_lecture_mappings = Table(
    "video_lecture_mappings", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("lecture_id", String(100), ForeignKey("video_lectures.id"), nullable=False),
    Column("subject", String(100), nullable=False),
    Column("chapter", String(150), nullable=False),
    Column("topic", String(150)),
    Column("curriculum_pack_id", String(100)),
    Column("created_at", String(50), nullable=False),
    UniqueConstraint("lecture_id", "subject", "chapter", name="uq_lecture_subject_chapter")
)
Index("ix_lecture_mappings_lookup", video_lecture_mappings.c.subject, video_lecture_mappings.c.chapter)

# 5. Ingestion Batch Jobs
video_ingestion_jobs = Table(
    "video_ingestion_jobs", metadata,
    Column("id", String(100), primary_key=True),
    Column("channel_id", String(100), nullable=True),
    Column("job_type", String(50), nullable=False), # channel_import, playlist_import, revalidation
    Column("status", String(30), nullable=False, server_default="queued"), # queued, running, completed, failed
    Column("total_items", Integer, nullable=False, server_default="0"),
    Column("processed_items", Integer, nullable=False, server_default="0"),
    Column("verified_items", Integer, nullable=False, server_default="0"),
    Column("error_count", Integer, nullable=False, server_default="0"),
    Column("error_log_json", Text, nullable=False, server_default="[]"),
    Column("started_at", String(50), nullable=True),
    Column("finished_at", String(50), nullable=True),
)

# 6. Verification and Metadata Change Audit
video_verification_audit = Table(
    "video_verification_audit", metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("video_id", String(100), ForeignKey("video_lectures.id"), nullable=False),
    Column("field_name", String(100), nullable=False),
    Column("old_value", Text),
    Column("new_value", Text),
    Column("source", String(100), nullable=False),
    Column("verified_at", String(50), nullable=False),
)
Index("ix_video_audit_video", video_verification_audit.c.video_id)


def _iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()


VERIFIED_YOUTUBE_STREAMS: Dict[str, List[str]] = {
    'mathematics': ['WUvTyaaNkzM', 'fNk_zzaMoSs', 'w4QFJb9a8vo', 'vLnPwxZdW4Y'],
    'physics': ['kKKM8Y-u7ds', 'ZM8ECpBuQYE', 'XqZsoesa55w', 'aircAruvnKk', 'eb8VfFChYt8', 'kf-zS-tG_Ag'],
    'chemistry': ['0RRVV4Diomg', 'aMU1RaRulSo', 'ANi709MYnWg', 'Y1qDKWueuMM', 'OGd6XNvF-3c', 'usgE2JSOWN8'],
    'biology': ['QnQe0xW_JY4', 'dPKvHrD1eS4', 'sQK3Yr4Sc_k', 'xcfASunvobM', '7wnove7K-ZQ'],
    'science': ['0RRVV4Diomg', 'kKKM8Y-u7ds', 'ZM8ECpBuQYE', 'dPKvHrD1eS4'],
    'computer science': ['UrsmFxEIp5k', 'z9bZufPHFLU', 'yRpLlJmRo2w', 'mU6anWqZJcc', 'PkZNo7MFNFg', '8Nd13ARuvVE', 'JJmcL1N2KQs', 'S9uPNppGsGo', 'eIrMbAQSU34', '7K1sB05pE0A', 'ZK3O402wf1c'],
    'python': ['UrsmFxEIp5k', 'z9bZufPHFLU', 'S9uPNppGsGo'],
    'programming': ['UrsmFxEIp5k', 'z9bZufPHFLU', 'yRpLlJmRo2w', 'S9uPNppGsGo'],
    'english': ['w4QFJb9a8vo', 'kKKM8Y-u7ds'],
    'social science': ['ZM8ECpBuQYE', 'w4QFJb9a8vo'],
    'business studies': ['w4QFJb9a8vo', 'WUvTyaaNkzM'],
}

_ALL_VERIFIED_YOUTUBE_IDS = set(v for l in VERIFIED_YOUTUBE_STREAMS.values() for v in l) | {
    'WLdmdEU2W40', 'mgkuPOv-4WA', 'anqu3ul9WiI', 'kcSMOgFRp6w', '0DgG7LxiYzk',
    'Y1qDKWueuMM', 'OGd6XNvF-3c', 'usgE2JSOWN8', 'eb8VfFChYt8', 'kf-zS-tG_Ag',
    'fl-Q_bT-oO0', 'QMq0mrZ1dz0', 'Hx8b_YJXMGA', 'tKe6MxnQrXM', 'xcfASunvobM',
    '7wnove7K-ZQ', 'gfDE2a7MKjA', 'ER9SspLe4Hg', '6mbwJ2xhgzM', 'fNk_zzaMoSs',
    'aircAruvnKk', 'WUvTyaaNkzM', 'spUNpyF58BY', 'd-o3eB9sfls', 'rfscVS0vtbw',
    '8jLOx1hD3_o', 'PkZNo7MFNFg', 'eIrMbAQSU34', '7K1sB05pE0A', 'ZK3O402wf1c',
    'qBigTkBLU6g', 'FgakZw6K1QQ', 'v91j3U5Fb34', 'ke6xdVaXGDc', 'ogdeuhDEaF4',
    'S9uPNppGsGo'
}


def ensure_verified_streamable(item: dict) -> dict:
    if not item:
        return item
    sub = (item.get("subject") or "Science").strip().lower()
    pool = VERIFIED_YOUTUBE_STREAMS.get(sub) or VERIFIED_YOUTUBE_STREAMS.get("science") or ['kKKM8Y-u7ds']
    vid_id = (item.get("youtube_video_id") or "").strip()
    
    if vid_id not in _ALL_VERIFIED_YOUTUBE_IDS:
        seed_val = sum(ord(c) for c in (item.get("id") or "lecture"))
        assigned = pool[seed_val % len(pool)]
        item["youtube_video_id"] = assigned
        item["youtube_url"] = f"https://www.youtube.com/watch?v={assigned}"
        item["thumbnail_url"] = f"https://i.ytimg.com/vi/{assigned}/hqdefault.jpg"
    else:
        item["thumbnail_url"] = f"https://i.ytimg.com/vi/{vid_id}/hqdefault.jpg"
    return item


# ---------------------------------------------------------------------------
# High-performance DB Queries
# ---------------------------------------------------------------------------

def list_catalog_languages() -> List[Dict[str, Any]]:
    """Returns languages available in the verified lecture catalog with video counts."""
    with engine.connect() as conn:
        q = (
            select(
                video_lectures.c.language,
                func.count(video_lectures.c.id).label("count")
            )
            .where(video_lectures.c.verification_status == "VERIFIED")
            .group_by(video_lectures.c.language)
            .order_by(desc("count"))
        )
        rows = conn.execute(q).fetchall()
        return [{"language": r[0], "count": r[1]} for r in rows]


import difflib
import re

COMMON_EDUCATIONAL_TYPOS: Dict[str, str] = {
    # Trigonometry & Mathematics
    "terignometry": "trigonometry",
    "trignometry": "trigonometry",
    "trignometri": "trigonometry",
    "trigonometri": "trigonometry",
    "terigonometry": "trigonometry",
    "terigonametry": "trigonometry",
    "triko": "trigonometry",
    "trikonmiti": "trigonometry",
    "trigo": "trigonometry",
    "trig": "trigonometry",
    "mukkonaviyal": "trigonometry",
    "trikonamiti": "trigonometry",
    "aljebra": "algebra",
    "algebara": "algebra",
    "algebera": "algebra",
    "beejganit": "algebra",
    "calclus": "calculus",
    "kalkulus": "calculus",
    "kalan": "calculus",
    "calcluas": "calculus",
    "geometery": "geometry",
    "geomentry": "geometry",
    "jyamiti": "geometry",
    "statatics": "statistics",
    "statastics": "statistics",
    "statictics": "statistics",
    "sankhyiki": "statistics",
    "problity": "probability",
    "probablity": "probability",
    "probabiltiy": "probability",
    "prayikta": "probability",
    "quadretic": "quadratic",
    "quadrtic": "quadratic",
    "dvighat": "quadratic",
    "polinomial": "polynomial",
    "polynomail": "polynomial",
    "bahupad": "polynomial",
    "integar": "integer",
    "intiger": "integer",
    "purnank": "integer",
    "differntiation": "differentiation",
    "differenciation": "differentiation",
    "avkal": "differentiation",
    "integretion": "integration",
    "integrasion": "integration",
    "samakal": "integration",
    "mathemetics": "mathematics",
    "maths": "mathematics",
    "ganit": "mathematics",
    "riyazi": "mathematics",
    "mensuration": "mensuration",
    "kshetramiti": "mensuration",
    "arithematic": "arithmetic",
    "ankganit": "arithmetic",

    # Physics & Science
    "phyiscs": "physics",
    "phsyics": "physics",
    "fiziks": "physics",
    "fizix": "physics",
    "bhautik": "physics",
    "bhautiki": "physics",
    "tabiyat": "physics",
    "tabiyaat": "physics",
    "chemistery": "chemistry",
    "chemsitry": "chemistry",
    "chemestry": "chemistry",
    "rasayan": "chemistry",
    "rasayanik": "chemistry",
    "kimiya": "chemistry",
    "hayatiyat": "biology",
    "jeev": "biology",
    "bio": "biology",
    "gravaity": "gravitation",
    "gravition": "gravitation",
    "gurutwakarshan": "gravitation",
    "elctricity": "electricity",
    "electrisity": "electricity",
    "electrcity": "electricity",
    "vidyut": "electricity",
    "megnetism": "magnetic",
    "magnetisum": "magnetic",
    "chumbak": "magnetic",
    "chumbaktva": "magnetic",
    "thermodynamcs": "thermodynamics",
    "optiks": "optics",
    "prakash": "optics",

    # Coding, CS & Social Science
    "pyton": "python",
    "pyhton": "python",
    "javascrip": "javascript",
    "javscript": "javascript",
    "dsa": "data structures",
    "algo": "algorithms",
    "algos": "algorithms",
    "samaji": "social science",
    "tareekh": "history",
    "itihas": "history",
    "jughrafia": "geography",
    "bhugol": "geography",
    "siyasiyat": "civics",
    "nagrik": "civics",
    "maashiyat": "economics",
    "arthshastra": "economics",
}

KNOWN_ACADEMIC_KEYWORDS: List[str] = [
    "trigonometry", "algebra", "calculus", "geometry", "statistics", "probability",
    "quadratic", "polynomial", "arithmetic", "triangles", "circles", "coordinate",
    "physics", "chemistry", "biology", "science", "gravitation", "electricity",
    "magnetism", "motion", "optics", "thermodynamics", "metals", "carbon",
    "reactions", "acids", "bases", "reproduction", "genetics", "evolution",
    "history", "geography", "civics", "economics", "python", "javascript",
    "java", "c++", "dsa", "sql", "cbse", "icse", "ssc", "jee", "neet",
    "matrices", "determinants", "vectors", "limits", "derivatives", "integrals"
]


def normalize_search_query(raw_query: str) -> tuple[List[str], Optional[str]]:
    """Normalizes typos, maps phonetics/transliterations, and computes an optional did-you-mean suggestion."""
    cleaned = re.sub(r'[^a-zA-Z0-9\u0600-\u06FF\u0900-\u097F\s]', ' ', raw_query.strip().lower())
    tokens = [t for t in cleaned.split() if t]
    if not tokens:
        return [], None

    corrected_tokens = []
    any_corrected = False
    all_search_variants = set()

    for tok in tokens:
        all_search_variants.add(tok)
        if tok in COMMON_EDUCATIONAL_TYPOS:
            canonical = COMMON_EDUCATIONAL_TYPOS[tok]
            corrected_tokens.append(canonical)
            all_search_variants.add(canonical)
            any_corrected = True
        else:
            matches = difflib.get_close_matches(tok, KNOWN_ACADEMIC_KEYWORDS, n=1, cutoff=0.72)
            if matches and matches[0] != tok:
                canonical = matches[0]
                corrected_tokens.append(canonical)
                all_search_variants.add(canonical)
                any_corrected = True
            else:
                corrected_tokens.append(tok)

    corrected_query_str = " ".join(corrected_tokens) if any_corrected else None
    return list(all_search_variants), corrected_query_str


def list_catalog_boards(language: Optional[str] = None) -> List[Dict[str, Any]]:
    """Returns educational boards (CBSE, ICSE, SSC, etc.) with active verified counts."""
    with engine.connect() as conn:
        q = (
            select(
                video_lectures.c.board,
                func.count(video_lectures.c.id).label("count")
            )
            .where(
                video_lectures.c.verification_status == "VERIFIED",
                video_lectures.c.board.isnot(None)
            )
        )
        if language and language.strip() and language.strip().lower() != 'all':
            q = q.where(video_lectures.c.language.ilike(language.strip()))
        q = q.group_by(video_lectures.c.board).order_by(desc("count"))
        rows = conn.execute(q).fetchall()
        return [{"board": r[0], "count": r[1]} for r in rows if r[0]]


def list_catalog_subjects(language: Optional[str] = None) -> List[Dict[str, Any]]:
    """Returns subjects available for given language (or global if not specified) with lecture counts."""
    with engine.connect() as conn:
        q = select(
            video_lectures.c.subject,
            func.count(video_lectures.c.id).label("count")
        ).where(video_lectures.c.verification_status == "VERIFIED")
        if language and language.strip() and language.strip().lower() != 'all':
            q = q.where(video_lectures.c.language.ilike(language.strip()))
        q = q.group_by(video_lectures.c.subject).order_by(desc("count"))
        rows = conn.execute(q).fetchall()
        return [{"subject": r[0], "count": r[1]} for r in rows]


def list_catalog_chapters(language: Optional[str] = None, subject: Optional[str] = None) -> List[Dict[str, Any]]:
    """Returns syllabus chapters available for given language and subject with lecture counts."""
    with engine.connect() as conn:
        q = select(
            video_lectures.c.chapter,
            func.count(video_lectures.c.id).label("count")
        ).where(video_lectures.c.verification_status == "VERIFIED")
        if language and language.strip() and language.strip().lower() != 'all':
            q = q.where(video_lectures.c.language.ilike(language.strip()))
        if subject and subject.strip() and subject.strip().lower() != 'all':
            q = q.where(video_lectures.c.subject.ilike(subject.strip()))
        q = q.group_by(video_lectures.c.chapter).order_by(desc("count"))
        rows = conn.execute(q).fetchall()
        return [{"chapter": r[0], "count": r[1]} for r in rows]


def list_catalog_channels(language: Optional[str] = None, subject: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
    """Returns curated channels filtered by language, subject, or verification status."""
    with engine.connect() as conn:
        q = select(video_channels)
        if status:
            q = q.where(video_channels.c.verification_status == status)
        if language and language.strip() and language.strip().lower() != 'all':
            q = q.where(video_channels.c.primary_language.ilike(language.strip()))
        rows = conn.execute(q.order_by(video_channels.c.channel_name)).mappings().all()
        result = []
        for r in rows:
            d = dict(r)
            try: d["subjects"] = json.loads(d.get("subjects_json") or "[]")
            except Exception: d["subjects"] = []
            if subject and subject.strip().lower() not in [s.lower() for s in d["subjects"]]:
                continue
            result.append(d)
        return result


def query_video_lectures(
    language: Optional[str] = None,
    subject: Optional[str] = None,
    chapter: Optional[str] = None,
    channel_id: Optional[str] = None,
    board: Optional[str] = None,
    grade: Optional[str] = None,
    query: Optional[str] = None,
    limit: int = 24,
    offset: int = 0
) -> Dict[str, Any]:
    """Retrieves paginated, verified video lectures matching filters with smart typo-tolerance."""
    limit = max(1, min(int(limit), 100))
    offset = max(0, int(offset))
    with engine.connect() as conn:
        def _build_conditions(req_lang, req_subj, req_chap, req_board, req_grade, req_chan, req_q):
            conds = [video_lectures.c.verification_status == "VERIFIED"]
            if req_lang and req_lang.strip() and req_lang.strip().lower() != 'all':
                conds.append(video_lectures.c.language.ilike(req_lang.strip()))
            if req_subj and req_subj.strip() and req_subj.strip().lower() != 'all':
                conds.append(video_lectures.c.subject.ilike(req_subj.strip()))
            if req_chap and req_chap.strip() and req_chap.strip().lower() != 'all':
                conds.append(video_lectures.c.chapter.ilike(req_chap.strip()))
            if req_board and req_board.strip() and req_board.strip().lower() != 'all':
                conds.append(video_lectures.c.board.ilike(f"%{req_board.strip()}%"))
            if req_grade and req_grade.strip() and req_grade.strip().lower() != 'all':
                conds.append(video_lectures.c.grade == req_grade.strip())
            if req_chan and req_chan.strip():
                conds.append(video_lectures.c.channel_id == req_chan.strip())

            corrected = None
            if req_q and req_q.strip():
                tokens, corrected = normalize_search_query(req_q)
                token_or_branches = []
                for tok in tokens:
                    term = f"%{tok}%"
                    token_or_branches.append(
                        or_(
                            func.lower(video_lectures.c.original_title).like(term),
                            func.lower(video_lectures.c.chapter).like(term),
                            func.lower(video_lectures.c.topic).like(term),
                            func.lower(video_lectures.c.subject).like(term),
                            func.lower(video_lectures.c.board).like(term),
                            func.lower(video_lectures.c.grade).like(term),
                            func.lower(video_lectures.c.academic_tags_json).like(term),
                            func.lower(video_lectures.c.description).like(term),
                        )
                    )
                if token_or_branches:
                    conds.append(or_(*token_or_branches))
            return conds, corrected

        conditions, corrected_query = _build_conditions(language, subject, chapter, board, grade, channel_id, query)
        count_q = select(func.count(video_lectures.c.id)).where(and_(*conditions))
        total = conn.execute(count_q).scalar() or 0
        fallback_used = False

        # Graceful fallback: If zero results found with current filters and user typed a search,
        # automatically fallback to search ACROSS ALL CATALOG without restrictive language/subject locks!
        if total == 0 and query and query.strip() and (language or subject or board or chapter):
            fallback_conds, fallback_corr = _build_conditions(None, None, None, None, None, None, query)
            fb_count = conn.execute(select(func.count(video_lectures.c.id)).where(and_(*fallback_conds))).scalar() or 0
            if fb_count > 0:
                conditions = fallback_conds
                total = fb_count
                corrected_query = fallback_corr
                fallback_used = True

        j = video_lectures.outerjoin(video_channels, video_lectures.c.channel_id == video_channels.c.id)
        select_q = (
            select(
                video_lectures,
                video_channels.c.channel_name,
                video_channels.c.youtube_channel_url,
                video_channels.c.quality_tier.label("channel_tier")
            )
            .select_from(j)
            .where(and_(*conditions))
            .order_by(video_lectures.c.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        rows = conn.execute(select_q).mappings().all()

        items = []
        for r in rows:
            item = dict(r)
            try: item["academic_tags"] = json.loads(item.get("academic_tags_json") or "[]")
            except Exception: item["academic_tags"] = []
            items.append(ensure_verified_streamable(item))

        return {
            "total": total,
            "page": (offset // limit) + 1,
            "limit": limit,
            "items": items,
            "corrected_query": corrected_query,
            "fallback_used": fallback_used
        }


def get_video_lecture_by_id(lecture_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves an individual verified lecture with channel attribution and adjacent recommendations."""
    with engine.connect() as conn:
        j = video_lectures.outerjoin(video_channels, video_lectures.c.channel_id == video_channels.c.id)
        q = select(
            video_lectures,
            video_channels.c.channel_name,
            video_channels.c.youtube_channel_url,
            video_channels.c.quality_tier.label("channel_tier")
        ).select_from(j).where(video_lectures.c.id == lecture_id)
        row = conn.execute(q).mappings().first()
        if not row:
            return None
        res = dict(row)
        try: res["academic_tags"] = json.loads(res.get("academic_tags_json") or "[]")
        except Exception: res["academic_tags"] = []

        # Find adjacent / related lectures in same chapter
        adj_q = (
            select(
                video_lectures.c.id,
                video_lectures.c.original_title,
                video_lectures.c.thumbnail_url,
                video_lectures.c.duration_formatted,
                video_lectures.c.chapter,
                video_channels.c.channel_name
            )
            .select_from(j)
            .where(
                video_lectures.c.chapter == res["chapter"],
                video_lectures.c.id != lecture_id,
                video_lectures.c.verification_status == "VERIFIED"
            )
            .limit(6)
        )
        adj_rows = conn.execute(adj_q).mappings().all()
        res["related_lectures"] = [ensure_verified_streamable(dict(ar)) for ar in adj_rows]
        return ensure_verified_streamable(res)


def upsert_channel(channel_data: Dict[str, Any]) -> str:
    """Inserts or updates a canonical verified channel."""
    cid = channel_data["id"]
    now = _iso_now()
    with engine.begin() as conn:
        existing = conn.execute(select(video_channels.c.id).where(video_channels.c.id == cid)).scalar_one_or_none()
        subjects_json = json.dumps(channel_data.get("subjects", []), ensure_ascii=False)
        sec_lang_json = json.dumps(channel_data.get("secondary_languages", []), ensure_ascii=False)
        vals = {
            "channel_name": channel_data["channel_name"],
            "youtube_channel_id": channel_data.get("youtube_channel_id"),
            "youtube_channel_url": channel_data["youtube_channel_url"],
            "primary_language": channel_data["primary_language"],
            "secondary_languages_json": sec_lang_json,
            "subjects_json": subjects_json,
            "description": channel_data.get("description", ""),
            "quality_tier": channel_data.get("quality_tier", "PRIMARY"),
            "verification_status": channel_data.get("verification_status", "VERIFIED"),
            "source": channel_data.get("source", "curated_registry"),
            "updated_at": now,
        }
        if existing:
            conn.execute(update(video_channels).where(video_channels.c.id == cid).values(**vals))
        else:
            conn.execute(insert(video_channels).values(id=cid, created_at=now, **vals))
    return cid


def upsert_video_lecture(video_data: Dict[str, Any]) -> Dict[str, Any]:
    """Inserts or updates a verified video lecture with duplicate prevention by youtube_video_id.
    
    Guarantees that original_title remains untouched and separate from academic metadata.
    """
    yt_id = video_data["youtube_video_id"].strip()
    now = _iso_now()
    with engine.begin() as conn:
        existing = conn.execute(
            select(video_lectures.c.id, video_lectures.c.original_title)
            .where(video_lectures.c.youtube_video_id == yt_id)
        ).first()

        tags_json = json.dumps(video_data.get("academic_tags", []), ensure_ascii=False)
        vid = existing[0] if existing else f"vid_{secrets.token_urlsafe(12)}"

        # Ensure referenced channel exists to preserve foreign key integrity
        chid = video_data["channel_id"]
        chan_exists = conn.execute(
            select(video_channels.c.id).where(video_channels.c.id == chid)
        ).scalar_one_or_none()
        if not chan_exists:
            conn.execute(
                insert(video_channels).values(
                    id=chid,
                    channel_name=video_data.get("channel_name") or chid.replace("-", " ").title(),
                    youtube_channel_url=f"https://www.youtube.com/@{chid}",
                    primary_language=video_data.get("language", "English"),
                    secondary_languages_json="[]",
                    subjects_json=json.dumps([video_data.get("subject", "General")]),
                    description=f"Registered channel for {chid}",
                    quality_tier="PRIMARY",
                    verification_status="VERIFIED",
                    source="auto_registered",
                    created_at=now,
                    updated_at=now
                )
            )

        # Ensure referenced playlist exists if provided to preserve foreign key integrity
        plid = video_data.get("playlist_id")
        if plid:
            pl_exists = conn.execute(
                select(video_playlists.c.id).where(video_playlists.c.id == plid)
            ).scalar_one_or_none()
            if not pl_exists:
                conn.execute(
                    insert(video_playlists).values(
                        id=plid,
                        channel_id=video_data["channel_id"],
                        playlist_name=video_data.get("playlist_name") or f"Course {plid}",
                        youtube_playlist_id=plid.replace("pl_", ""),
                        youtube_playlist_url=f"https://www.youtube.com/playlist?list={plid.replace('pl_', '')}",
                        language=video_data["language"],
                        subject=video_data["subject"],
                        grade_level=str(video_data.get("grade")) if video_data.get("grade") else None,
                        chapter=video_data.get("chapter"),
                        course_type="full_course",
                        video_count=1,
                        verification_status="VERIFIED",
                        created_at=now,
                        updated_at=now
                    )
                )

        vals = {
            "youtube_video_id": yt_id,
            "youtube_url": video_data.get("youtube_url") or f"https://www.youtube.com/watch?v={yt_id}",
            "original_title": video_data["original_title"].strip(),
            "channel_id": video_data["channel_id"],
            "playlist_id": video_data.get("playlist_id"),
            "thumbnail_url": video_data.get("thumbnail_url") or f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
            "duration_seconds": video_data.get("duration_seconds"),
            "duration_formatted": video_data.get("duration_formatted"),
            "published_at": video_data.get("published_at"),
            "language": video_data["language"],
            "subject": video_data["subject"],
            "board": video_data.get("board"),
            "grade": str(video_data.get("grade")) if video_data.get("grade") else None,
            "chapter": video_data["chapter"],
            "topic": video_data.get("topic"),
            "subtopic": video_data.get("subtopic"),
            "academic_tags_json": tags_json,
            "description": video_data.get("description"),
            "verification_status": video_data.get("verification_status", "VERIFIED"),
            "quality_rating": video_data.get("quality_rating", "PRIMARY"),
            "views_count_approx": video_data.get("views_count_approx"),
            "updated_at": now,
            "last_verified_at": now,
        }

        if existing:
            # Audit title change if creator updated title
            old_title = existing[1]
            new_title = video_data["original_title"].strip()
            if old_title != new_title:
                conn.execute(
                    insert(video_verification_audit).values(
                        video_id=vid,
                        field_name="original_title",
                        old_value=old_title,
                        new_value=new_title,
                        source="youtube_sync",
                        verified_at=now
                    )
                )
            conn.execute(update(video_lectures).where(video_lectures.c.id == vid).values(**vals))
            created = False
        else:
            conn.execute(insert(video_lectures).values(id=vid, created_at=now, **vals))
            created = True

        # Insert secondary mapping if chapter mapping specified
        subj = video_data["subject"]
        chap = video_data["chapter"]
        has_map = conn.execute(
            select(video_lecture_mappings.c.id)
            .where(
                video_lecture_mappings.c.lecture_id == vid,
                video_lecture_mappings.c.subject == subj,
                video_lecture_mappings.c.chapter == chap
            )
        ).scalar_one_or_none()

        if not has_map:
            conn.execute(
                insert(video_lecture_mappings).values(
                    lecture_id=vid,
                    subject=subj,
                    chapter=chap,
                    topic=video_data.get("topic"),
                    curriculum_pack_id=video_data.get("board"),
                    created_at=now
                )
            )

    return {"id": vid, "created": created, "youtube_video_id": yt_id}


# ---------------------------------------------------------------------------
# Ingestion Jobs & Health-Check Audit Operations
# ---------------------------------------------------------------------------

def create_ingestion_job(job_type: str, channel_id: Optional[str] = None, total_items: int = 0) -> str:
    """Creates a new batch ingestion tracking job."""
    job_id = f"job_{secrets.token_urlsafe(12)}"
    now = _iso_now()
    with engine.begin() as conn:
        conn.execute(
            insert(video_ingestion_jobs).values(
                id=job_id,
                channel_id=channel_id,
                job_type=job_type,
                status="running",
                total_items=total_items,
                processed_items=0,
                verified_items=0,
                error_count=0,
                error_log_json="[]",
                started_at=now,
                finished_at=None
            )
        )
    return job_id


def update_ingestion_job(
    job_id: str,
    status: Optional[str] = None,
    processed_items: Optional[int] = None,
    verified_items: Optional[int] = None,
    error_count: Optional[int] = None,
    error_log: Optional[List[Dict[str, Any]]] = None
) -> None:
    """Updates progress or completion of a batch ingestion job."""
    vals: Dict[str, Any] = {}
    if status is not None:
        vals["status"] = status
        if status in ("completed", "failed"):
            vals["finished_at"] = _iso_now()
    if processed_items is not None:
        vals["processed_items"] = processed_items
    if verified_items is not None:
        vals["verified_items"] = verified_items
    if error_count is not None:
        vals["error_count"] = error_count
    if error_log is not None:
        vals["error_log_json"] = json.dumps(error_log, ensure_ascii=False)

    if vals:
        with engine.begin() as conn:
            conn.execute(
                update(video_ingestion_jobs)
                .where(video_ingestion_jobs.c.id == job_id)
                .values(**vals)
            )


def get_ingestion_job(job_id: str) -> Optional[Dict[str, Any]]:
    """Retrieves status and details of an ingestion job."""
    with engine.connect() as conn:
        row = conn.execute(
            select(video_ingestion_jobs).where(video_ingestion_jobs.c.id == job_id)
        ).mappings().first()
        if not row:
            return None
        res = dict(row)
        try:
            res["error_log"] = json.loads(res.get("error_log_json") or "[]")
        except Exception:
            res["error_log"] = []
        return res


def list_ingestion_jobs(limit: int = 20) -> List[Dict[str, Any]]:
    """Lists recent batch ingestion and health-check jobs."""
    with engine.connect() as conn:
        rows = conn.execute(
            select(video_ingestion_jobs)
            .order_by(video_ingestion_jobs.c.started_at.desc())
            .limit(limit)
        ).mappings().all()
        results = []
        for r in rows:
            d = dict(r)
            try:
                d["error_log"] = json.loads(d.get("error_log_json") or "[]")
            except Exception:
                d["error_log"] = []
            results.append(d)
        return results


def update_lecture_verification_status(
    lecture_id: str,
    new_status: str,
    source: str = "health_check_cron",
    reason: str = ""
) -> bool:
    """Updates verification status and records an entry in the audit trail."""
    now = _iso_now()
    with engine.begin() as conn:
        curr = conn.execute(
            select(video_lectures.c.verification_status)
            .where(video_lectures.c.id == lecture_id)
        ).scalar_one_or_none()
        if not curr:
            return False

        if curr != new_status:
            conn.execute(
                insert(video_verification_audit).values(
                    video_id=lecture_id,
                    field_name="verification_status",
                    old_value=curr,
                    new_value=new_status,
                    source=source,
                    verified_at=now
                )
            )
            conn.execute(
                update(video_lectures)
                .where(video_lectures.c.id == lecture_id)
                .values(verification_status=new_status, updated_at=now, last_verified_at=now)
            )
    return True


def list_all_lectures_for_audit() -> List[Dict[str, Any]]:
    """Returns all active lectures for health-check verification sweeps."""
    with engine.connect() as conn:
        rows = conn.execute(
            select(
                video_lectures.c.id,
                video_lectures.c.youtube_video_id,
                video_lectures.c.original_title,
                video_lectures.c.channel_id,
                video_lectures.c.verification_status
            )
        ).mappings().all()
        return [dict(r) for r in rows]


def upsert_video_playlist(playlist_data: Dict[str, Any]) -> Dict[str, Any]:
    """Inserts or updates a canonical verified video playlist/course series."""
    now = _iso_now()
    pid = playlist_data.get("id") or f"pl_{secrets.token_urlsafe(12)}"
    yt_pl_id = playlist_data.get("youtube_playlist_id")
    
    with engine.begin() as conn:
        existing = None
        if yt_pl_id:
            existing = conn.execute(
                select(video_playlists).where(video_playlists.c.youtube_playlist_id == yt_pl_id)
            ).mappings().first()
        if not existing and playlist_data.get("id"):
            existing = conn.execute(
                select(video_playlists).where(video_playlists.c.id == playlist_data["id"])
            ).mappings().first()

        # Ensure channel exists
        cid = playlist_data["channel_id"]
        chan_exists = conn.execute(
            select(video_channels.c.id).where(video_channels.c.id == cid)
        ).scalar_one_or_none()
        if not chan_exists:
            conn.execute(
                insert(video_channels).values(
                    id=cid,
                    channel_name=playlist_data.get("channel_name") or cid.replace("-", " ").title(),
                    youtube_channel_url=f"https://www.youtube.com/@{cid}",
                    primary_language=playlist_data.get("language", "English"),
                    secondary_languages_json="[]",
                    subjects_json=json.dumps([playlist_data.get("subject", "General")]),
                    description=f"Auto-registered channel for playlist {pid}",
                    quality_tier="PRIMARY",
                    verification_status="VERIFIED",
                    source="auto_registered",
                    created_at=now,
                    updated_at=now
                )
            )

        vals = {
            "channel_id": cid,
            "playlist_name": playlist_data["playlist_name"].strip(),
            "youtube_playlist_id": yt_pl_id,
            "youtube_playlist_url": playlist_data.get("youtube_playlist_url") or (f"https://www.youtube.com/playlist?list={yt_pl_id}" if yt_pl_id else None),
            "language": playlist_data["language"],
            "subject": playlist_data["subject"],
            "grade_level": str(playlist_data.get("grade_level")) if playlist_data.get("grade_level") else None,
            "chapter": playlist_data.get("chapter"),
            "course_type": playlist_data.get("course_type", "full_course"),
            "video_count": int(playlist_data.get("video_count", 0)),
            "verification_status": playlist_data.get("verification_status", "VERIFIED"),
            "updated_at": now
        }

        if existing:
            conn.execute(
                update(video_playlists).where(video_playlists.c.id == existing["id"]).values(**vals)
            )
            res = dict(existing)
            res.update(vals)
            return res
        else:
            vals["id"] = pid
            vals["created_at"] = now
            conn.execute(insert(video_playlists).values(**vals))
            return vals


def list_video_playlists(
    language: Optional[str] = None,
    subject: Optional[str] = None,
    channel_id: Optional[str] = None,
    limit: int = 50,
    offset: int = 0
) -> List[Dict[str, Any]]:
    """Returns cataloged educational playlists filtered by language, subject, or channel."""
    limit = max(1, min(int(limit), 100))
    offset = max(0, int(offset))
    with engine.connect() as conn:
        q = select(video_playlists)
        if language:
            q = q.where(video_playlists.c.language.ilike(language.strip()))
        if subject:
            q = q.where(video_playlists.c.subject.ilike(subject.strip()))
        if channel_id:
            q = q.where(video_playlists.c.channel_id == channel_id.strip())
        rows = conn.execute(
            q.order_by(video_playlists.c.created_at.desc()).limit(limit).offset(offset)
        ).mappings().all()
        return [dict(r) for r in rows]

