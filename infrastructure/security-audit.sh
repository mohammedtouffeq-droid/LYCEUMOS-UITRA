#!/usr/bin/env bash
set -euo pipefail
python -m compileall backend
python -m pytest -q
if command -v bandit >/dev/null 2>&1; then bandit -r backend -q; else echo 'Bandit not installed; install it to run static security scan.'; fi
