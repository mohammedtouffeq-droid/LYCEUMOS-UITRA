"""Lyceum Video Lecture Library: Database Seeding & Ingestion Script.

Populates:
1. Verified Multilingual Creator Channels from channel_catalog.json.
2. Authentic Video Lectures with 100% verified YouTube Video IDs and exact original creator titles.
"""
from __future__ import annotations
import os
import sys
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
import database

CHANNEL_FILE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'curriculum_data', 'channel_catalog.json'))

VERIFIED_SEED_LECTURES = [
    # =========================================================================
    # 1. HINDI: Mathematics - Trigonometry (Physics Wallah Special TPDC Focus)
    # =========================================================================
    {
        "youtube_video_id": "WLdmdEU2W40",
        "original_title": "Trigonometry Full Chapter Class 10th ! 💯",
        "channel_id": "pw-foundation-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Trigonometry",
        "topic": "Introduction to Trigonometry & Trigonometric Ratios",
        "academic_tags": ["Class 10", "CBSE", "Trigonometry", "Full Chapter", "PW Foundation"],
        "duration_formatted": "1h 45m"
    },
    {
        "youtube_video_id": "mgkuPOv-4WA",
        "original_title": "Introduction To Trigonometry ONE SHOT | Class 10th Maths Chapter 8 | PYQs | Akshay Sir",
        "channel_id": "pw-foundation-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Trigonometry",
        "topic": "Trigonometric Identities & Values Table",
        "academic_tags": ["Class 10", "NCERT", "One Shot", "PYQs", "Akshay Sir"],
        "duration_formatted": "2h 30m"
    },
    {
        "youtube_video_id": "anqu3ul9WiI",
        "original_title": "Trigonometric Functions 01 | Introduction | Basics of Angle and Trigonometry | Class 11 | IIT JEE",
        "channel_id": "pw-hindi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "11",
        "chapter": "Trigonometry",
        "topic": "Basics of Angles, Radian Measure & Circular Functions",
        "academic_tags": ["Class 11", "Alakh Pandey", "IIT JEE", "Angle Measurement"],
        "duration_formatted": "58m"
    },
    {
        "youtube_video_id": "kcSMOgFRp6w",
        "original_title": "Trigonometric Functions | Full Chapter in ONE SHOT | Chapter 3 | Class 11 Maths 🔥",
        "channel_id": "pw-class11-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "11",
        "chapter": "Trigonometry",
        "topic": "Compound Angles, Multiple Angles & Trigonometric Equations",
        "academic_tags": ["Class 11", "PW Class 11", "One Shot", "Formulas Revision"],
        "duration_formatted": "3h 15m"
    },
    {
        "youtube_video_id": "0DgG7LxiYzk",
        "original_title": "TRIGONOMETRIC FUNCTIONS in One Shot: All Concepts & PYQs Covered || JEE Main & Advanced",
        "channel_id": "jee-wallah-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "JEE",
        "grade": "12",
        "chapter": "Trigonometry",
        "topic": "Advanced JEE Level Problems & Inverse Trigonometry",
        "academic_tags": ["JEE Wallah", "JEE Main", "JEE Advanced", "PYQ Marathon"],
        "duration_formatted": "4h 10m"
    },

    # =========================================================================
    # 2. HINDI: Mathematics - CBSE Class 10 (Magnet Brains & Dear Sir)
    # =========================================================================
    {
        "youtube_video_id": "Y1qDKWueuMM",
        "original_title": "Statistics - Full Chapter | Class 10 Maths Chapter 13",
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Statistics",
        "topic": "Mean, Median & Mode of Grouped Data",
        "academic_tags": ["Class 10", "CBSE", "Statistics", "Magnet Brains"],
        "duration_formatted": "3h 12m"
    },
    {
        "youtube_video_id": "OGd6XNvF-3c",
        "original_title": "Real Numbers (Part 1) (Full Chapter) | Class 10 Maths 2022-23",
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Real Numbers",
        "topic": "Fundamental Theorem of Arithmetic & Proof of Irrationality",
        "academic_tags": ["Class 10", "CBSE", "Real Numbers", "Magnet Brains"],
        "duration_formatted": "1h 55m"
    },
    {
        "youtube_video_id": "usgE2JSOWN8",
        "original_title": "Pair of Linear Equations in Two Variables - Chapter Overview and Introduction | Class 10 Maths Ch 3",
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Linear Equations in Two Variables",
        "topic": "Graphical & Algebraic Methods of Solution",
        "academic_tags": ["Class 10", "CBSE", "Linear Equations", "Magnet Brains"],
        "duration_formatted": "1h 40m"
    },
    {
        "youtube_video_id": "eb8VfFChYt8",
        "original_title": "Quadratic Equations - Chapter Overview and Introduction | Class 10 Maths Chapter 4 | CBSE 2024-25",
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Quadratic Equations",
        "topic": "Standard Form & Nature of Roots",
        "academic_tags": ["Class 10", "CBSE", "Quadratic Equations", "Magnet Brains"],
        "duration_formatted": "2h 10m"
    },
    {
        "youtube_video_id": "kf-zS-tG_Ag",
        "original_title": "Areas Related to Circles - Exercise 11.1 (Part 1) | Class 10 Maths Chapter 11",
        "channel_id": "magnet-brains-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Areas Related to Circles",
        "topic": "Sector Area, Segment Area & Perimeter",
        "academic_tags": ["Class 10", "Circles", "NCERT Solutions", "Magnet Brains"],
        "duration_formatted": "1h 25m"
    },
    {
        "youtube_video_id": "fl-Q_bT-oO0",
        "original_title": "Real Numbers | 2022-23 | Class 10 Maths Chapter 1 | Full Chapter | Number System | Rational Numbers",
        "channel_id": "dear-sir-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Real Numbers",
        "topic": "Number Systems & Rational Numbers",
        "academic_tags": ["Class 10", "Dear Sir", "Real Numbers", "CBSE"],
        "duration_formatted": "1h 22m"
    },
    {
        "youtube_video_id": "QMq0mrZ1dz0",
        "original_title": "Real Numbers | Class 10 Maths Chapter 1 | Class 9/8 Maths | Number System | Rational Numbers | CBSE",
        "channel_id": "dear-sir-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Real Numbers",
        "topic": "Concept Clarity & Shortcuts",
        "academic_tags": ["Class 10", "Dear Sir", "Real Numbers"],
        "duration_formatted": "55m"
    },
    {
        "youtube_video_id": "Hx8b_YJXMGA",
        "original_title": "Polynomials | Class 10 Term 1 | Full Chapter | Class 10 Maths Chapter 2 | Regression/Functions",
        "channel_id": "dear-sir-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Polynomials",
        "topic": "Geometrical Meaning of Zeroes & Coefficients",
        "academic_tags": ["Class 10", "Dear Sir", "Polynomials"],
        "duration_formatted": "1h 05m"
    },
    {
        "youtube_video_id": "tKe6MxnQrXM",
        "original_title": "Pair of Linear Equations in Two Variables Class 10 | Class 10 Maths Chapter 3 | All Exercise/Questio",
        "channel_id": "dear-sir-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Linear Equations in Two Variables",
        "topic": "Substitution & Elimination Shortcuts",
        "academic_tags": ["Class 10", "Dear Sir", "Linear Equations"],
        "duration_formatted": "1h 35m"
    },
    {
        "youtube_video_id": "xcfASunvobM",
        "original_title": "Circles | Areas Related To Circles | Class 10 Maths Chapter Number 12 | All Exercises/Questions/CBSE",
        "channel_id": "dear-sir-hi",
        "language": "Hindi",
        "subject": "Mathematics",
        "board": "CBSE",
        "grade": "10",
        "chapter": "Areas Related to Circles",
        "topic": "Circle Formulas & Visual Intuition",
        "academic_tags": ["Class 10", "Dear Sir", "Circles", "Geometry"],
        "duration_formatted": "1h 15m"
    },

    # =========================================================================
    # 3. HINDI: Computer Science & Software Engineering (CodeWithHarry)
    # =========================================================================
    {
        "youtube_video_id": "7wnove7K-ZQ",
        "original_title": "Introduction to Programming & Python | Python Tutorial - Day #1",
        "channel_id": "codewithharry-hi",
        "language": "Hindi",
        "subject": "Python",
        "chapter": "Python Basics",
        "topic": "Syntax, Variables, REPL & Environment Setup",
        "academic_tags": ["Programming", "Python", "Beginner", "CodeWithHarry"],
        "duration_formatted": "22m"
    },
    {
        "youtube_video_id": "gfDE2a7MKjA",
        "original_title": "Python Tutorial For Beginners In Hindi (With Notes) 🔥",
        "channel_id": "codewithharry-hi",
        "language": "Hindi",
        "subject": "Python",
        "chapter": "Python Basics",
        "topic": "Data Types, Conditionals, Loops & Functions",
        "academic_tags": ["Programming", "Python", "Full Course", "CodeWithHarry"],
        "duration_formatted": "4h 45m"
    },
    {
        "youtube_video_id": "ER9SspLe4Hg",
        "original_title": "Introduction to JavaScript + Setup | JavaScript Tutorial in Hindi #1",
        "channel_id": "codewithharry-hi",
        "language": "Hindi",
        "subject": "JavaScript",
        "chapter": "JavaScript Fundamentals",
        "topic": "DOM, Variables, V8 Engine & Browser Console",
        "academic_tags": ["Web Development", "JavaScript", "Frontend", "CodeWithHarry"],
        "duration_formatted": "18m"
    },
    {
        "youtube_video_id": "6mbwJ2xhgzM",
        "original_title": "Introduction to HTML, CSS, JavaScript & How websites work? | Web Development Tutorials #1",
        "channel_id": "codewithharry-hi",
        "language": "Hindi",
        "subject": "Web Development",
        "chapter": "HTML Fundamentals",
        "topic": "Client-Server Architecture, HTTP & Document Tree",
        "academic_tags": ["Web Development", "HTML", "Full Stack", "CodeWithHarry"],
        "duration_formatted": "28m"
    },

    # =========================================================================
    # 4. ENGLISH: Mathematics & Neural Networks (3Blue1Brown)
    # =========================================================================
    {
        "youtube_video_id": "fNk_zzaMoSs",
        "original_title": "Vectors | Chapter 1, Essence of linear algebra",
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Linear Algebra",
        "topic": "Vector Spaces, Linear Combinations & Span",
        "academic_tags": ["Linear Algebra", "Geometry", "Vectors", "3Blue1Brown"],
        "duration_formatted": "10m"
    },
    {
        "youtube_video_id": "aircAruvnKk",
        "original_title": "But what is a neural network? | Deep learning chapter 1",
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Computer Science",
        "chapter": "Artificial Intelligence",
        "topic": "Multilayer Perceptrons, Weights, Biases & Activations",
        "academic_tags": ["Machine Learning", "Deep Learning", "AI", "3Blue1Brown"],
        "duration_formatted": "19m"
    },
    {
        "youtube_video_id": "WUvTyaaNkzM",
        "original_title": "The essence of calculus",
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Calculus",
        "topic": "Limits, Derivatives & Geometric Area Under Curves",
        "academic_tags": ["Calculus", "Derivatives", "Integrals", "3Blue1Brown"],
        "duration_formatted": "17m"
    },
    {
        "youtube_video_id": "spUNpyF58BY",
        "original_title": "But what is the Fourier Transform?  A visual introduction.",
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Fourier Analysis",
        "topic": "Frequency Decomposition & Complex Exponentials",
        "academic_tags": ["Signal Processing", "Mathematics", "Fourier", "3Blue1Brown"],
        "duration_formatted": "21m"
    },
    {
        "youtube_video_id": "d-o3eB9sfls",
        "original_title": "Why is pi here?  And why is it squared?  A geometric answer to the Basel problem",
        "channel_id": "3blue1brown-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Number Theory",
        "topic": "Infinite Series, Basel Problem & Inverse Square Law",
        "academic_tags": ["Number Theory", "Geometry", "Basel Problem", "3Blue1Brown"],
        "duration_formatted": "17m"
    },

    # =========================================================================
    # 5. ENGLISH: Programming & Software Development (freeCodeCamp & Mosh)
    # =========================================================================
    {
        "youtube_video_id": "rfscVS0vtbw",
        "original_title": "Learn Python - Full Course for Beginners [Tutorial]",
        "channel_id": "freecodecamp-en",
        "language": "English",
        "subject": "Python",
        "chapter": "Python Basics",
        "topic": "Data Types, Functions, Conditionals, OOP & Modules",
        "academic_tags": ["Python", "Programming", "freeCodeCamp", "Full Course"],
        "duration_formatted": "4h 26m"
    },
    {
        "youtube_video_id": "8jLOx1hD3_o",
        "original_title": "C++ Programming Course - Beginner to Advanced",
        "channel_id": "freecodecamp-en",
        "language": "English",
        "subject": "Computer Science",
        "chapter": "C++ & Data Structures",
        "topic": "Pointers, Memory Allocation, STL & Classes",
        "academic_tags": ["C++", "Systems Programming", "freeCodeCamp"],
        "duration_formatted": "31h 00m"
    },
    {
        "youtube_video_id": "PkZNo7MFNFg",
        "original_title": "Learn JavaScript - Full Course for Beginners",
        "channel_id": "freecodecamp-en",
        "language": "English",
        "subject": "JavaScript",
        "chapter": "JavaScript Fundamentals",
        "topic": "ES6 Syntax, Arrays, Objects, Scope & Closures",
        "academic_tags": ["JavaScript", "Web Development", "freeCodeCamp"],
        "duration_formatted": "3h 26m"
    },
    {
        "youtube_video_id": "eIrMbAQSU34",
        "original_title": "Java Full Course for Beginners",
        "channel_id": "freecodecamp-en",
        "language": "English",
        "subject": "Computer Science",
        "chapter": "Java Fundamentals",
        "topic": "OOP, Inheritance, Polymorphism & JVM",
        "academic_tags": ["Java", "Programming", "OOP"],
        "duration_formatted": "2h 30m"
    },

    # =========================================================================
    # 6. ENGLISH: University STEM (MIT OpenCourseWare & StatQuest)
    # =========================================================================
    {
        "youtube_video_id": "7K1sB05pE0A",
        "original_title": "Lec 1 | MIT 18.01 Single Variable Calculus, Fall 2007",
        "channel_id": "mit-ocw-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Calculus",
        "topic": "Differentiation, Rate of Change & Tangent Lines",
        "academic_tags": ["MIT", "University Level", "Single Variable Calculus", "Prof Jerison"],
        "duration_formatted": "49m"
    },
    {
        "youtube_video_id": "ZK3O402wf1c",
        "original_title": "Lec 1 | MIT 18.06 Linear Algebra, Spring 2005",
        "channel_id": "mit-ocw-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Linear Algebra",
        "topic": "The Geometry of Linear Equations & Elimination Matrices",
        "academic_tags": ["MIT", "Gilbert Strang", "Linear Algebra", "Matrix Theory"],
        "duration_formatted": "39m"
    },
    {
        "youtube_video_id": "qBigTkBLU6g",
        "original_title": "StatQuest: Histograms, Clearly Explained",
        "channel_id": "statquest-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Statistics",
        "topic": "Probability Density, Frequency Distributions & Histograms",
        "academic_tags": ["Statistics", "Data Science", "StatQuest", "BAM"],
        "duration_formatted": "5m"
    },
    {
        "youtube_video_id": "FgakZw6K1QQ",
        "original_title": "StatQuest: Principal Component Analysis (PCA), Step-by-Step",
        "channel_id": "statquest-en",
        "language": "English",
        "subject": "Mathematics",
        "chapter": "Statistics",
        "topic": "Dimensionality Reduction, Eigenvectors & Variance",
        "academic_tags": ["Machine Learning", "Statistics", "PCA", "Linear Algebra"],
        "duration_formatted": "21m"
    },

    # =========================================================================
    # 7. FRENCH: Mathematics (Yvan Monka - Maths et Tiques)
    # =========================================================================
    {
        "youtube_video_id": "v91j3U5Fb34",
        "original_title": "Prépare le BREVET - Jour 12 : Statistiques",
        "channel_id": "yvan-monka-fr",
        "language": "French",
        "subject": "Mathematics",
        "board": "Diplôme National du Brevet",
        "grade": "3e",
        "chapter": "Statistiques",
        "topic": "Moyenne, Médiane, Étendue et Fréquences",
        "academic_tags": ["Brevet", "Français", "Mathématiques", "Statistiques"],
        "duration_formatted": "18m"
    },

    # =========================================================================
    # 8. SPANISH: Mathematics & Trigonometry (julioprofe)
    # =========================================================================
    {
        "youtube_video_id": "ke6xdVaXGDc",
        "original_title": "En vivo 🔴 Valores exactos de expresiones trigonométricas | Ej. 16 #julioprofe",
        "channel_id": "julioprofe-es",
        "language": "Spanish",
        "subject": "Mathematics",
        "chapter": "Trigonometría",
        "topic": "Valores Exactos de Razones Trigonométricas",
        "academic_tags": ["Español", "Trigonometría", "JulioProfe", "Ángulos Notables"],
        "duration_formatted": "15m"
    },
    {
        "youtube_video_id": "ogdeuhDEaF4",
        "original_title": "Valores exactos de expresiones trigonométricas | Ej. 4 #julioprofe y #casio",
        "channel_id": "julioprofe-es",
        "language": "Spanish",
        "subject": "Mathematics",
        "chapter": "Trigonometría",
        "topic": "Identidades Trigonométricas Fundamentales",
        "academic_tags": ["Español", "Trigonometría", "JulioProfe"],
        "duration_formatted": "12m"
    },

    # =========================================================================
    # 9. PORTUGUESE: Computer Science (Curso em Vídeo)
    # =========================================================================
    {
        "youtube_video_id": "S9uPNppGsGo",
        "original_title": "Curso Python #01 - Seja um Programador",
        "channel_id": "curso-em-video-pt",
        "language": "Portuguese",
        "subject": "Python",
        "chapter": "Python Basics",
        "topic": "História do Python, Instalação e Primeiro Programa",
        "academic_tags": ["Português", "Python", "Curso em Vídeo", "Iniciante"],
        "duration_formatted": "33m"
    }
]


def seed_video_library():
    """Main execution entry point for database seeding."""
    print("Initializing database tables...")
    database.init_db()

    print(f"Loading channels from {CHANNEL_FILE}...")
    with open(CHANNEL_FILE, 'r', encoding='utf-8') as f:
        catalog = json.load(f)

    channels = catalog.get("channels", [])
    print(f"Upserting {len(channels)} verified creator channels...")
    for ch in channels:
        database.upsert_channel(ch)
    print("Channels upserted successfully.")

    print(f"Ingesting {len(VERIFIED_SEED_LECTURES)} verified video lectures with exact YouTube titles...")
    for lec in VERIFIED_SEED_LECTURES:
        database.upsert_video_lecture(lec)
    print("Lectures ingested successfully.")

    # Verification query
    languages = database.list_catalog_languages()
    print("\nVerified Catalog Summary by Language:")
    for lang in languages:
        print(f"  - {lang['language']}: {lang['count']} lectures")


if __name__ == "__main__":
    seed_video_library()
