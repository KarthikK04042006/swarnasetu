"""Dispute-reconciliation agent comparing jeweller vs karigar confirmed/claimed values."""

import json
import uuid

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ledger_service import utc_now_iso
from app.llm_client import call_anthropic
from app.models import LedgerEntry, Order, Settlement
from app.schemas import ApprovalsOut, DisputeDiff, SettlementOut


def _to_settlement_out(row: Settlement) -> SettlementOut:
    diffs_raw = json.loads(row.diffs_json)
    return SettlementOut(
        settlement_id=row.id,
        order_id=row.order_id,
        jeweller_total_mg=row.jeweller_total_mg,
        karigar_total_mg=row.karigar_total_mg,
        diffs=[DisputeDiff(**d) for d in diffs_raw],
        proposed_adjustment_mg=row.proposed_adjustment_mg,
        rationale=row.rationale,
        approvals=ApprovalsOut(
            jeweller=row.approved_by_jeweller,
            karigar=row.approved_by_karigar,
        ),
        status=row.status,  # type: ignore[arg-type]
    )


def _side_values_for_entry(entry: LedgerEntry) -> tuple[int, int]:
    """Return deterministic (jeweller_mg, karigar_mg) values for a ledger entry."""
    st = entry.status_record
    if st.status == "DISPUTED":
        claimed = st.claimed_weight_mg if st.claimed_weight_mg is not None else entry.gold_weight_mg
        if st.disputed_by == "karigar":
            jeweller_val = entry.gold_weight_mg if (st.confirmed_by_jeweller or entry.created_by == "jeweller") else 0
            karigar_val = claimed
        else:
            jeweller_val = claimed
            karigar_val = entry.gold_weight_mg if (st.confirmed_by_karigar or entry.created_by == "karigar") else 0
        return jeweller_val, karigar_val

    if st.status == "CONFIRMED":
        return entry.gold_weight_mg, entry.gold_weight_mg

    # PENDING: only the confirming/creating side currently backs the value.
    jeweller_val = entry.gold_weight_mg if st.confirmed_by_jeweller else 0
    karigar_val = entry.gold_weight_mg if st.confirmed_by_karigar else 0
    return jeweller_val, karigar_val


def _build_rationale(
    *,
    order_id: str,
    jeweller_total_mg: int,
    karigar_total_mg: int,
    proposed_adjustment_mg: int,
    diffs: list[DisputeDiff],
) -> str:
    gap_mg = karigar_total_mg - jeweller_total_mg
    template = (
        f"For order {order_id}, jeweller-confirmed return/scrap records total "
        f"{jeweller_total_mg} mg ({jeweller_total_mg / 1000:.3f}g) while karigar-side "
        f"records total {karigar_total_mg} mg ({karigar_total_mg / 1000:.3f}g), "
        f"a gap of {abs(gap_mg)} mg across {len(diffs)} item(s). "
        f"Proposing a midpoint adjustment of {proposed_adjustment_mg:+d} mg "
        f"({proposed_adjustment_mg / 1000:+.3f}g) to jeweller-side totals pending dual approval."
    )

    llm_text = call_anthropic(
        system_prompt=(
            "You are a neutral mediator for gold karigar job-work reconciliation. "
            "Rewrite the exact deterministic figures provided in clear, non-accusatory plain English. "
            "Do not alter any numbers."
        ),
        user_prompt=(
            f"Order: {order_id}\n"
            f"Jeweller total (mg): {jeweller_total_mg}\n"
            f"Karigar total (mg): {karigar_total_mg}\n"
            f"Proposed adjustment to jeweller total (mg): {proposed_adjustment_mg}\n"
            f"Diffs: {[d.model_dump() for d in diffs]}\n"
            "Write 2 concise neutral sentences."
        ),
    )
    return llm_text or template


def reconcile_order_dispute(db: Session, order_id: str) -> SettlementOut:
    """Compare jeweller vs karigar records for an order and propose a dual-approval settlement."""
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

    entries = db.scalars(
        select(LedgerEntry)
        .where(LedgerEntry.order_id == order_id)
        .order_by(LedgerEntry.seq.asc())
    ).all()

    jeweller_total_mg = 0
    karigar_total_mg = 0
    diffs: list[DisputeDiff] = []

    for entry in entries:
        if entry.type not in ("RETURN", "SCRAP"):
            # Still check for weight discrepancies on ISSUE entries if disputed/pending
            j_val, k_val = _side_values_for_entry(entry)
            if j_val != k_val:
                diffs.append(
                    DisputeDiff(
                        entry_id=entry.id,
                        field="gold_weight_mg",
                        jeweller_value=j_val,
                        karigar_value=k_val,
                    )
                )
            continue

        j_val, k_val = _side_values_for_entry(entry)
        jeweller_total_mg += j_val
        karigar_total_mg += k_val
        if j_val != k_val:
            diffs.append(
                DisputeDiff(
                    entry_id=entry.id,
                    field="gold_weight_mg",
                    jeweller_value=j_val,
                    karigar_value=k_val,
                )
            )

    midpoint_mg = (jeweller_total_mg + karigar_total_mg) // 2
    proposed_adjustment_mg = midpoint_mg - jeweller_total_mg

    rationale = _build_rationale(
        order_id=order_id,
        jeweller_total_mg=jeweller_total_mg,
        karigar_total_mg=karigar_total_mg,
        proposed_adjustment_mg=proposed_adjustment_mg,
        diffs=diffs,
    )

    settlement = Settlement(
        id=f"stl-{uuid.uuid4().hex[:8]}",
        order_id=order_id,
        jeweller_total_mg=jeweller_total_mg,
        karigar_total_mg=karigar_total_mg,
        diffs_json=json.dumps([d.model_dump() for d in diffs]),
        proposed_adjustment_mg=proposed_adjustment_mg,
        rationale=rationale,
        approved_by_jeweller=False,
        approved_by_karigar=False,
        status="PROPOSED",
        created_at=utc_now_iso(),
        is_simulated=True,
    )
    db.add(settlement)
    db.commit()
    db.refresh(settlement)
    return _to_settlement_out(settlement)


def approve_settlement(db: Session, settlement_id: str, party: str) -> SettlementOut:
    """Record party approval; transitions status to SETTLED only when both approve."""
    settlement = db.get(Settlement, settlement_id)
    if settlement is None:
        raise HTTPException(status_code=404, detail=f"Settlement {settlement_id} not found")

    if party == "jeweller":
        settlement.approved_by_jeweller = True
    else:
        settlement.approved_by_karigar = True

    if settlement.approved_by_jeweller and settlement.approved_by_karigar:
        settlement.status = "SETTLED"
        disputed_entries = db.scalars(
            select(LedgerEntry).where(LedgerEntry.order_id == settlement.order_id)
        ).all()
        now_iso = utc_now_iso()
        for entry in disputed_entries:
            st = entry.status_record
            if st.status == "DISPUTED":
                st.status = "CONFIRMED"
                st.confirmed_by_jeweller = True
                st.confirmed_by_karigar = True
                st.updated_at = now_iso

    db.commit()
    db.refresh(settlement)
    return _to_settlement_out(settlement)

