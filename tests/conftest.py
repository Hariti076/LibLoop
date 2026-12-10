"""Isolate pytest from the demo SQLite database.

Must set DATABASE_URL before any app modules import the engine.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
TEST_DB = ROOT / "tests" / "_isolated_libloop_test.db"

if str(BACKEND) not in sys.path:
    sys.path.insert(0, str(BACKEND))

if TEST_DB.exists():
    TEST_DB.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["SEED_DEMO_DATA"] = "true"
os.environ["ENVIRONMENT"] = "test"

# Ensure settings cache cannot keep a previous URL if modules were imported earlier.
try:
    from app.config import get_settings

    get_settings.cache_clear()
except Exception:
    pass
