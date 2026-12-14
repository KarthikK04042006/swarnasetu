"""Service layer for append-only hash-chained ledger operations."""

from datetime import datetime, timezone
import uuid

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ledger_hash import GENESIS_HASH, compute_entry_hash
from app.models import LedgerEntry, LedgerEntryStatus
from app.schemas import LedgerEntryOut, VerifyResponse


def utc_now_iso() -> str:
    """Return current UTC timestamp as deterministic ISO 8601 string."""
    return (
        datetime.now(timezone.utc)
        .replace(microsecond=0)
        .isoformat()
        .replace("+00:00", "Z")
    )


def to_ledger_entry_out(entry: LedgerEntry) -> LedgerEntryOut:
    """Combine immutable LedgerEntry and mutable LedgerEntryStatus into API schema."""
    st = entry.status_record
    return LedgerEntryOut(
        id=entry.id,
        order_id=entry.order_id,
        karigar_id=entry.karigar_id,
        jeweller_id=entry.jeweller_id,
        type=entry.type,  # type: ignore[arg-type]
        gold_weight_mg=entry.gold_weight_mg,
        amount_inr=entry.amount_inr,
        purity=entry.purity,
        note=entry.note,
        created_by=entry.created_by,  # type: ignore[arg-type]
        status=st.status,  # type: ignore[arg-type]
        confirmed_by_jeweller=st.confirmed_by_jeweller,
        confirmed_by_karigar=st.confirmed_by_karigar,
        prev_hash=entry.prev_hash,
        hash=entry.hash,
        created_at=entry.created_at,
        is_simulated=entry.is_simulated,
    )


def append_ledger_entry(
    db: Session,
    *,
    order_id: str,
    karigar_id: str,
    jeweller_id: str,
    entry_type: str,
    gold_weight_mg: int,
    amount_inr: int | None,
    purity: str,
    note: str,
    created_by: str,
    entry_id: str | None = None,
    created_at: str | None = None,
    confirmed_by_jeweller: bool | None = None,
    confirmed_by_karigar: bool | None = None,
    status: str | None = None,
    disputed_by: str | None = None,
    dispute_reason: str | None = None,
    claimed_weight_mg: int | None = None,
    is_simulated: bool = True,
) -> LedgerEntry:
    """Append a new hash-chained ledger entry and its initial status row."""
    latest = db.scalar(select(LedgerEntry).order_by(LedgerEntry.seq.desc()).limit(1))
    prev_hash = latest.hash if latest is not None else GENESIS_HASH

    eid = entry_id or f"led-{uuid.uuid4().hex[:10]}"
    ts = created_at or utc_now_iso()
    fields = {
        "id": eid,
        "order_id": order_id,
        "karigar_id": karigar_id,
        "jeweller_id": jeweller_id,
        "type": entry_type,
        "gold_weight_mg": gold_weight_mg,
        "amount_inr": amount_inr,
        "purity": purity,
        "note": note,
        "created_by": created_by,
        "created_at": ts,
        "is_simulated": is_simulated,
    }
    entry_hash = compute_entry_hash(prev_hash, fields)

    entry = LedgerEntry(
        id=eid,
        order_id=order_id,
        karigar_id=karigar_id,
        jeweller_id=jeweller_id,
        type=entry_type,
        gold_weight_mg=gold_weight_mg,
        amount_inr=amount_inr,
        purity=purity,
        note=note,
        created_by=created_by,
        prev_hash=prev_hash,
        hash=entry_hash,
        created_at=ts,
        is_simulated=is_simulated,
    )
    db.add(entry)
    db.flush()

    c_jew = (
        confirmed_by_jeweller
        if confirmed_by_jeweller is not None
        else (created_by == "jeweller")
    )
    c_kar = (
        confirmed_by_karigar
        if confirmed_by_karigar is not None
        else (created_by == "karigar")
    )
    resolved_status = status or ("CONFIRMED" if (c_jew and c_kar) else "PENDING")

    status_row = LedgerEntryStatus(
        entry_id=eid,
        status=resolved_status,
        confirmed_by_jeweller=c_jew,
        confirmed_by_karigar=c_kar,
        disputed_by=disputed_by,
        dispute_reason=dispute_reason,
        claimed_weight_mg=claimed_weight_mg,
        updated_at=ts,
    )
    db.add(status_row)
    db.flush()
    db.refresh(entry)
    return entry


def confirm_ledger_entry(db: Session, entry_id: str, party: str) -> LedgerEntry:
    """Confirm a ledger entry on behalf of jeweller or karigar without touching hashed content."""
    entry = db.scalar(select(LedgerEntry).where(LedgerEntry.id == entry_id))
    if entry is None:
        raise HTTPException(status_code=404, detail=f"Ledger entry {entry_id} not found")

    st = entry.status_record
    if st.status == "DISPUTED":
        raise HTTPException(
            status_code=409,
            detail=f"Ledger entry {entry_id} is DISPUTED and cannot be confirmed directly",
        )

    if party == "jeweller":
        st.confirmed_by_jeweller = True
    else:
        st.confirmed_by_karigar = True

    if st.confirmed_by_jeweller and st.confirmed_by_karigar:
        st.status = "CONFIRMED"
    st.updated_at = utc_now_iso()

    db.commit()
    db.refresh(entry)
    return entry


def dispute_ledger_entry(
    db: Session,
    entry_id: str,
    party: str,
    reason: str,
    claimed_weight_mg: int,
) -> LedgerEntry:
    """Mark a ledger entry as DISPUTED in the separate status table."""
    entry = db.scalar(select(LedgerEntry).where(LedgerEntry.id == entry_id))
    if entry is None:
        raise HTTPException(status_code=404, detail=f"Ledger entry {entry_id} not found")

    st = entry.status_record
    st.status = "DISPUTED"
    st.disputed_by = party
    st.dispute_reason = reason
    st.claimed_weight_mg = claimed_weight_mg
    st.updated_at = utc_now_iso()

    db.commit()
    db.refresh(entry)
    return entry


def verify_ledger_chain(db: Session) -> VerifyResponse:
    """Verify prev_hash linkage and SHA-256 digests across all ledger entries."""
    entries = db.scalars(select(LedgerEntry).order_by(LedgerEntry.seq.asc())).all()
    expected_prev = GENESIS_HASH
    for entry in entries:
        if entry.prev_hash != expected_prev:
            return VerifyResponse(valid=False, broken_at_entry_id=entry.id)

        fields = {
            "id": entry.id,
            "order_id": entry.order_id,
            "karigar_id": entry.karigar_id,
            "jeweller_id": entry.jeweller_id,
            "type": entry.type,
            "gold_weight_mg": entry.gold_weight_mg,
            "amount_inr": entry.amount_inr,
            "purity": entry.purity,
            "note": entry.note,
            "created_by": entry.created_by,
            "created_at": entry.created_at,
            "is_simulated": entry.is_simulated,
        }
        expected_hash = compute_entry_hash(entry.prev_hash, fields)
        if entry.hash != expected_hash:
            return VerifyResponse(valid=False, broken_at_entry_id=entry.id)

        expected_prev = entry.hash

    return VerifyResponse(valid=True, broken_at_entry_id=None)

