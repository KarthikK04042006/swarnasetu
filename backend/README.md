# SwarnaSetu Backend

FastAPI + SQLite (SQLAlchemy) backend for **SwarnaSetu** — verifiable gold job-work ledger, dual confirmation, ML wastage & delivery-risk agents, dispute reconciliation, multilingual voice draft parser (`kn`/`hi`/`en`), and consent-gated karigar trust records.

> **Note:** All seeded data is **SIMULATED** (`"is_simulated": true`) for hackathon demonstration purposes.

## Prerequisites

- Python 3.11+
- Virtual environment (recommended on `E:\SwarnaSetu\.venv`)

## Setup

```powershell
cd E:\SwarnaSetu\backend
E:\SwarnaSetu\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Optional environment variables:
- `ANTHROPIC_API_KEY`: enables Claude-assisted multilingual voice parsing and dispute rationale phrasing (falls back automatically to deterministic rule/template logic when unset).
- `SWARNASETU_DATABASE_URL`: overrides SQLite DB path (defaults to `E:\SwarnaSetu\backend\swarnasetu.db`).

## Run

From `E:\SwarnaSetu\backend`:

```powershell
E:\SwarnaSetu\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Or if `.venv` is activated:

```powershell
uvicorn app.main:app --reload --port 8000
```

- API base URL: `http://localhost:8000/api`
- Interactive docs: `http://localhost:8000/docs`
- CORS allowed origin: `http://localhost:5173`
- Reset & reseed demo data: `POST http://localhost:8000/api/demo/seed`

## Run Tests

From `E:\SwarnaSetu\backend`:

```powershell
E:\SwarnaSetu\.venv\Scripts\python.exe -m pytest -v --basetemp=E:\SwarnaSetu\.pytest-tmp
```

