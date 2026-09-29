#!/usr/bin/env python3
"""Run the complete backend suite in one pytest process.
The historical per-module subprocess runner is kept out of the release gate because
its process startup overhead can exceed CI/tool time budgets without changing test coverage.
"""
from __future__ import annotations
import os, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
os.environ["PYTHONPATH"] = str(BACKEND)
os.environ.setdefault("DATABASE_URL", f"sqlite:///{ROOT / '.release-test.db'}")

cmd = [sys.executable, "-m", "pytest", "-q", "--disable-warnings", str(BACKEND / "test_*.py")]
# Let pytest expand the glob by invoking through a shell-compatible command line.
cmd = [sys.executable, "-m", "pytest", "-q", "--disable-warnings", *map(str, sorted(BACKEND.glob("test_*.py")))]
completed = subprocess.run(cmd, cwd=BACKEND)
if completed.returncode:
    raise SystemExit(completed.returncode)
print(f"BACKEND_TEST_FILES={len(list(BACKEND.glob('test_*.py')))} PASS")
