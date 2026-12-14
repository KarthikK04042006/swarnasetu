# SwarnaSetu Frontend (Prototype)

Frontend for **SwarnaSetu** — a neutral, voice-first, dual-confirmed trust ledger for jeweller–karigar gold job-work (Tech4Bharat GAVS Hackathon, Jeweltech Problem 2.2).

> **Note:** All preloaded data in mock mode is simulated (`is_simulated: true`) and labelled in the UI.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4
- React Router (`/` role switcher, `/karigar` mobile-first app, `/jeweller` desktop dashboard)
- TanStack Query
- Lucide React icons

## Run Instructions

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Environment Variables (`frontend/.env`)

- `VITE_API_BASE` — Backend base URL (default: `http://localhost:8000/api`)
- `VITE_USE_MOCK` — Set to `true` to use the in-memory mock implementation of the full API contract; set to `false` to send requests to the live backend at `VITE_API_BASE`.

All API calls live in [`src/api/client.ts`](src/api/client.ts), with TypeScript contract types in [`src/types/contract.ts`](src/types/contract.ts) and the in-memory mock in [`src/api/mockDb.ts`](src/api/mockDb.ts).

## Build & Lint

```bash
cd frontend
npm run build
npm run lint
```

## 2-Minute Demo Script

1. **Start at `/` (0:00–0:15)**
   - Point out the persistent **"Simulated demo data"** banner at the top and the two dedicated interfaces: **Karigar Mobile View** (`/karigar`) and **Jeweller Desk** (`/jeweller`).
   - Open **`/karigar`**.

2. **Karigar Voice-First Flow at `/karigar` (0:15–0:55)**
   - Show the **language switcher** (`ಕನ್ನಡ` / `हिंदी` / `English`) and **My Open Orders** with clear due-date badges (e.g., *Sharma Wedding* due in 2 days, `48.000 g` issued).
   - Switch to **Speak (`ಮಾತನಾಡಿ` / `बोलें`)**. Tap a **Demo phrase** (or the mic button in a supported browser), tap **Check Entry**, and show the **large-type readback confirmation** (`POST /voice/parse`).
   - Tap **Confirm** to post a `PENDING` ledger entry (`POST /ledger/entries`).
   - Open **Approve (`ಒಪ್ಪಿಗೆ` / `मंजूरी`)** and confirm the jeweller's pending 35.000 g gold issue (`Desai Engagement`) so it turns **Confirmed by Both**.
   - Open **My Account (`ನನ್ನ ಖಾತೆ`)** to show the karigar's **Verified Portable Trust Record** and toggle the **credit-sharing consent switch** (`POST /karigars/{id}/consent`).

3. **Jeweller Dashboard & Agents at `/jeweller` (0:55–1:35)**
   - Switch to **`/jeweller`** via the header button.
   - Review the **4 summary cards** (Open Orders, HIGH-Risk Orders, Flagged Karigars, Pending Confirmations).
   - Expand **Sharma Wedding** in the Orders table to show the **Delivery-Risk Agent** (`HIGH RISK`, reasons citing the 2-day wedding deadline and concurrent 83.000 g load).
   - Scroll to **Karigars & Wastage Signal Panel** (`Ramesh Acharya`): show how the **Statistical AI** flags a 4.4% vs 2.1% personal baseline shift (`+2.68σ`) worded neutrally as a *Signal to Discuss*, while the flat **5% rule baseline** did not trigger.
   - In the **Shared Ledger**, click **Verify ledger integrity** (`GET /ledger/verify`) to demonstrate the green **PASS** hash-chain verification.

4. **AI Dispute Reconciliation at `/jeweller` (1:35–2:00)**
   - Scroll to **AI Dispute Reconciliation** (or click `Disputed • Reconcile →` on *Iyer Muhurtham*).
   - Click **Run Dispute Reconcile Agent** (`POST /agents/dispute/reconcile`).
   - Walk through the **side-by-side diff** (`20.450 g` jeweller scale vs `21.180 g` karigar scale) and the agent's `+0.365 g` midpoint proposal.
   - Click **Approve as Jeweller** (stays `PROPOSED`), then click **Approve as Karigar** — status flips to **`SETTLED`** only after both approve.
