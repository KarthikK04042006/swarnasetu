# SwarnaSetu Shared API Contract

Base URL: `http://localhost:8000/api` (JSON, CORS enabled for `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:5174`, `http://127.0.0.1:5174`)  
Weights are integers in **MILLIGRAMS** (`gold_weight_mg`) to avoid float errors. Dates are ISO 8601.  
All demo data is **SIMULATED** and must be labelled so in the UI and API (`"is_simulated": true`).

## Entities

- **Jeweller**: `{id, name}`
- **Karigar**: `{id, name, language: "kn"|"hi"|"en", phone_masked}`
- **Order**: `{id, jeweller_id, karigar_id, customer_label, item, due_date, status: "OPEN"|"DELIVERED"|"LATE", issued_weight_mg}`
- **LedgerEntry**: `{id, order_id, karigar_id, jeweller_id, type: "ISSUE"|"RETURN"|"SCRAP"|"PAYMENT", gold_weight_mg, amount_inr (PAYMENT only, else null), purity (e.g. "22K"), note, created_by: "jeweller"|"karigar", status: "PENDING"|"CONFIRMED"|"DISPUTED", confirmed_by_jeweller: bool, confirmed_by_karigar: bool, prev_hash, hash, created_at, is_simulated}`

## Endpoints

### Karigars & Orders
- `GET /karigars` -> `Karigar[]`
- `GET /orders?karigar_id=` -> `Order[]`
- `POST /orders` `{karigar_id, customer_label, item, due_date, issued_weight_mg}` -> `Order` (also creates an initial `ISSUE` ledger entry with `status: "PENDING"`, `created_by: "jeweller"`, `confirmed_by_jeweller: true`, `confirmed_by_karigar: false` for `issued_weight_mg`)

### Hash-Chained Append-Only Ledger
- `GET /ledger?karigar_id=&order_id=` -> `LedgerEntry[]` (oldest first)
- `POST /ledger/entries` `{order_id, karigar_id, type, gold_weight_mg, amount_inr?, purity, note, created_by}` -> `LedgerEntry` (`status` `PENDING`; creator's side auto-confirmed)
- `POST /ledger/entries/{id}/confirm` `{party: "jeweller"|"karigar"}` -> `LedgerEntry` (`CONFIRMED` when both confirmed)
- `POST /ledger/entries/{id}/dispute` `{party, reason, claimed_weight_mg}` -> `LedgerEntry` (`DISPUTED`)
- `GET /ledger/verify` -> `{valid: bool, broken_at_entry_id: string|null}`

### Voice Parse (Draft Only)
- `POST /voice/parse` `{transcript, language: "kn"|"hi"|"en", karigar_id}`  
  -> `{draft: {order_id|null, type, gold_weight_mg, purity|null, note}, readback_text, confidence: 0..1, needs_clarification: bool, clarification_question|null}`

### AI / ML Agents
- `GET /agents/wastage?karigar_id=`  
  -> `{karigar_id, baseline_pct, current_pct, z_score, flagged: bool, rule_baseline_flagged: bool, method, explanation, confidence: 0..1}`
- `GET /agents/delivery-risk?order_id=`  
  -> `{order_id, risk_score: 0..1, level: "LOW"|"MEDIUM"|"HIGH", days_to_due, reasons: string[]}`
- `POST /agents/dispute/reconcile` `{order_id}`  
  -> `{settlement_id, order_id, jeweller_total_mg, karigar_total_mg, diffs: [{entry_id, field, jeweller_value, karigar_value}], proposed_adjustment_mg, rationale, approvals: {jeweller: bool, karigar: bool}, status: "PROPOSED"|"SETTLED"}`
- `POST /settlements/{settlement_id}/approve` `{party}` -> same shape as reconcile (`SETTLED` only when both approve)

### Trust Record & Consent
- `GET /karigars/{id}/trust-record`  
  -> `{karigar_id, orders_delivered, on_time_rate, dispute_rate, avg_wastage_pct, share_consent: bool}`
- `POST /karigars/{id}/consent` `{share: bool}` -> `trust-record`

### Demo Seed
- `POST /demo/seed` -> `{ok: true}` (resets DB and loads simulated data)

## Errors
`{error: string, detail?: string}` with proper HTTP status codes.

