# SwarnaSetu

**A neutral, voice-first trust ledger for gold job-work.**

Team **gandadagudi** | Tech4Bharat: GAVS Hackathon 2026 | Theme: Jeweltech | Problem 2.2: *Gold given to karigars for job-work is tracked on trust, and disputes follow*

> **Status:** End-to-end prototype built and verified against **simulated** demo data (`"is_simulated": true`). The React frontend is integrated with the live FastAPI backend (dual-confirmed SHA-256 hash-chained ledger, Kannada/Hindi/English voice-parse draft + readback flow, statistical wastage anomaly detection vs. fixed-rule baseline, delivery-risk scoring, dual-approval dispute reconciliation, and consent-gated portable trust record). Live browser Web Speech recognition depends on browser/connectivity (demo phrases and typed fallback are provided), and real-world field validation with jewellers and karigars is planned next.

---

## The problem

Jewellers issue gold to karigars (artisan goldsmiths) by weight and receive finished pieces back with an agreed wastage. Today, issues are noted in a notebook or on a slip, wastage is agreed verbally, deadlines are chased by phone and accounts are squared at month end. The result is unexplained gold losses, disputes that sour long relationships, missed wedding dates and karigars waiting weeks to be paid.

The karigar has less power, and the only record is usually the jeweller's.

## The idea

SwarnaSetu ("bridge of gold") is a shared job-work ledger with an AI layer on top.

| Component | What it does |
|---|---|
| **Dual-confirmed ledger** | Every issue, return, scrap and payment entry needs confirmation from both the jeweller and the karigar. Entries are append-only; corrections are new entries. |
| **Voice-first interface** | A karigar speaks an entry in Kannada or Hindi. The system extracts the fields (karigar, item, weight, order, date) and reads them back for confirmation before saving. |
| **Wastage anomaly agent** | Learns normal wastage per karigar and item type and flags unusual deviations early, as a signal to discuss, never an accusation. |
| **Delivery-risk agent** | Combines due date, open workload and past turnaround to warn about orders at risk of missing an occasion date. |
| **Dispute-resolution agent** | When the two versions of an account differ, reconciles them against the transaction trail and proposes a settlement. Both parties must approve. |
| **Portable trust record** | A verified history of work delivered, on-time rate and dispute rate that the karigar owns and can share with consent. |

## Boundaries by design

- Settlements go to both parties for approval; AI only proposes.
- Each karigar has full access to his own account.
- Purity or weight claims rest on recorded entries, and any simulated data is clearly labelled.
- Flags state their basis and confidence.
- A karigar's record is shared with others (for example, lenders) only with his consent.

## Architecture

```
Interfaces       Karigar voice app  |  Jeweller web dashboard
AI agents        Voice extraction | Wastage anomaly | Delivery risk | Dispute resolver
Core services    Hash-chained ledger | Dual-approval workflow | Consent manager
Data and models  Per-karigar baselines | Rule-based comparison | Sample job-work data
```

- **Ledger:** append-only and hash-chained, so any tampering is detectable.
- **Voice:** speech recognition for Kannada and Hindi followed by LLM-based entity extraction with confirm-back.
- **Models:** statistical anomaly detection and a gradient-boosted delivery-risk model, each compared against a simple rule-based baseline so the value of the AI is measurable.
- **Agents:** orchestrated with Lyzr or a similar framework.

## What is built and verified

**Backend** (`/backend`, Python, FastAPI, SQLite, scikit-learn)
- Append-only, SHA-256 hash-chained ledger with tamper-check endpoint (`GET /api/ledger/verify`), and dual-confirmation workflow (entries become `CONFIRMED` only when both parties confirm; disputes supported; `POST /api/orders` automatically creates the initial `PENDING` `ISSUE` entry)
- Demo seed: 1 jeweller, 5 karigars (Kannada, Hindi, English), 30 orders, 6 months of simulated history (`is_simulated: true`)
- Wastage anomaly agent (Isolation Forest and z-score, shown next to a fixed-threshold rule baseline; excludes orders with disputed or pending returns)
- Delivery-risk agent (logistic regression model with readable reasons)
- Dispute-reconciliation agent (deterministic diff and proposed adjustment; settles only when both approve and marks underlying disputed entries `CONFIRMED` in the separate status table without altering hashed content)
- Voice-parse endpoint (rule-based parser for Kannada, Hindi and English transcripts with localized readback; optional Anthropic LLM path when `ANTHROPIC_API_KEY` is set)
- Trust record with consent control (`share_consent` gating)
- 11 automated `pytest` tests and live HTTP checks passing

**Frontend** (`/frontend`, React, Vite, TypeScript, Tailwind)
- Mobile-first karigar app in English, Hindi and Kannada: orders, voice entry with demo phrases and typed fallback, confirm/dispute pending entries, personal ledger and trust record with consent toggle
- Jeweller dashboard: summary cards, delivery-risk table, wastage signal panel, ledger with integrity check, dispute reconciliation with two-party approval, order creation
- End-to-end verified against the live backend (`VITE_USE_MOCK=false`), with verification screenshots in `frontend/docs-screenshots/`

## Caveats and planned next steps

- All seeded and demo records are **simulated** (`is_simulated: true`), and ML models are trained and evaluated only on simulated data
- Live browser Web Speech recognition in Kannada, Hindi and English depends on browser support and connectivity (demo phrases and typed input fallback are provided)
- Audio bytes are not sent to the server; `POST /api/voice/parse` takes a text transcript
- Real-world field validation with jewellers and karigars is planned next

## Run locally

Backend (from `/backend`):
```
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
Then open http://localhost:8000/docs and run `POST /api/demo/seed`.

Frontend (from `/frontend`):
```
npm install
cp .env.example .env           # set VITE_USE_MOCK=false to use the real backend
npm run dev
```
Open http://localhost:5173 (`/karigar` and `/jeweller`).

API contract: `docs/api-contract.md`. OpenAPI schema: `docs/openapi.json`.

## Business model

- **Now:** B2B SaaS. Monthly subscription per jeweller, scaled by active karigar accounts. Karigars use it free.
- **Next:** with consent, a verified work history supports lender partnerships for working-capital credit.
- **Later:** refiner and scrap-recovery tracking, then other job-work trades.
- **Go-to-market:** Bengaluru jewellery trade clusters, then jewellers' associations and the Arya Vysya trade network.

## Prototype plan (original)

1. Dual-confirmed ledger with a hash chain
2. Voice entry in Kannada and Hindi
3. Wastage anomaly flags and delivery-risk scores on simulated job-work data
4. Dispute-reconciliation flow
5. Field interviews with jewellers and karigars to validate the workflow

## Research and technical references

- **Vistaar benchmark and IndicWhisper** (AI4Bharat): open-source speech recognition models and benchmark covering Indian languages including Hindi and Kannada. Code and models: https://github.com/AI4Bharat/vistaar. Paper: https://arxiv.org/abs/2305.15386
- **Isolation Forest** (Liu, Ting and Zhou, ICDM 2008): a standard unsupervised anomaly-detection method we plan to test for wastage flags, alongside a simple rule baseline.
- **Hallmarking and HUID** (Bureau of Indian Standards): context for hallmark and stock record-keeping in Indian jewellery, from the Problem 2.1 and 2.2 background.

## Team

Karthik K | Sai Harsha | Gowtham R | Nithin ET

## License

To be decided before the prototype round. Note the hackathon rules on intellectual property when choosing.
