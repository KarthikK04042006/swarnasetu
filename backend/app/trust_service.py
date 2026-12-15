"""Karigar trust-record metrics and consent management."""

from statistics import mean

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.delivery_risk import _karigar_on_time_stats
from app.models import Karigar, LedgerEntry, Order
from app.schemas import TrustRecordOut


def get_trust_record(
    db: Session,
    karigar_id: str,
    *,
    require_share_consent: bool = False,
) -> TrustRecordOut:
    """Compute a karigar's trust record metrics and enforce share_consent when shared."""
    karigar = db.get(Karigar, karigar_id)
    if karigar is None:
        raise HTTPException(status_code=404, detail=f"Karigar {karigar_id} not found")

    if require_share_consent and not karigar.share_consent:
        raise HTTPException(
            status_code=403,
            detail="Trust data is not shareable because share_consent is false",
        )

    orders = list(
        db.scalars(select(Order).where(Order.karigar_id == karigar_id)).all()
    )
    delivered_orders = [o for o in orders if o.status == "DELIVERED"]
    on_time_rate, _, _ = _karigar_on_time_stats(orders)

    entries = list(
        db.scalars(select(LedgerEntry).where(LedgerEntry.karigar_id == karigar_id)).all()
    )
    if entries:
        disputed_count = sum(1 for e in entries if e.status_record.status == "DISPUTED")
        dispute_rate = disputed_count / len(entries)
    else:
        dispute_rate = 0.0

    wastages: list[float] = []
    entries_by_order: dict[str, list[LedgerEntry]] = {}
    for e in entries:
        entries_by_order.setdefault(e.order_id, []).append(e)

    for order in orders:
        o_entries = entries_by_order.get(order.id, [])
        confirmed_issues = [
            e for e in o_entries
            if e.type == "ISSUE" and e.status_record.status == "CONFIRMED"
        ]
        return_entries = [e for e in o_entries if e.type == "RETURN"]
        confirmed_returns = [
            e for e in return_entries if e.status_record.status == "CONFIRMED"
        ]
        if (
            not confirmed_issues
            or not confirmed_returns
            or any(e.status_record.status in ("PENDING", "DISPUTED") for e in return_entries)
        ):
            continue
        issued = sum(e.gold_weight_mg for e in confirmed_issues)
        returned = sum(e.gold_weight_mg for e in confirmed_returns)
        scrap = sum(
            e.gold_weight_mg
            for e in o_entries
            if e.type == "SCRAP" and e.status_record.status == "CONFIRMED"
        )
        if issued > 0:
            wastages.append(max(0.0, ((issued - returned - scrap) / issued) * 100.0))

    avg_wastage_pct = mean(wastages) if wastages else 0.0

    return TrustRecordOut(
        karigar_id=karigar_id,
        orders_delivered=len(delivered_orders),
        on_time_rate=round(on_time_rate, 3),
        dispute_rate=round(dispute_rate, 3),
        avg_wastage_pct=round(avg_wastage_pct, 2),
        share_consent=karigar.share_consent,
    )


def update_share_consent(db: Session, karigar_id: str, share: bool) -> TrustRecordOut:
    """Toggle a karigar's share_consent flag and return updated trust-record."""
    karigar = db.get(Karigar, karigar_id)
    if karigar is None:
        raise HTTPException(status_code=404, detail=f"Karigar {karigar_id} not found")

    karigar.share_consent = share
    db.commit()
    db.refresh(karigar)
    return get_trust_record(db, karigar_id)

