"""Pytest fixtures for SwarnaSetu backend tests (all files kept on E: drive)."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = str(Path(__file__).resolve().parent.parent)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_swarnasetu.db"
    monkeypatch.setenv("SWARNASETU_DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("SWARNASETU_AUTO_SEED", "true")

    # Reload db, models, seed, main so engine binds to the isolated test DB
    import importlib
    import app.db as db_mod
    import app.models as models_mod
    import app.ledger_service as ledger_service_mod
    import app.seed as seed_mod
    import app.main as main_mod

    importlib.reload(db_mod)
    importlib.reload(models_mod)
    importlib.reload(ledger_service_mod)
    importlib.reload(seed_mod)
    importlib.reload(main_mod)

    with TestClient(main_mod.app) as test_client:
        resp = test_client.post("/api/demo/seed")
        assert resp.status_code == 200
        yield test_client, db_file

