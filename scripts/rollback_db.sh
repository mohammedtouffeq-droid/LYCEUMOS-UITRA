#!/usr/bin/env bash
set -euo pipefail
# Explicit operational rollback; never auto-runs inside the API process.
cd "$(dirname "$0")/../backend"
TARGET="${1:--1}"
alembic downgrade "$TARGET"
