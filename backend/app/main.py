"""FastAPI application entry point for SwarnaSetu backend."""

from contextlib import asynccontextmanager
import os
import threading
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.agents.delivery_risk import assess_delivery_risk
from app.agents.reconcile import approve_settlement, reconcile_order_dispute
from app.agents.wastage import analyze_wastage
from app.db import Base, SessionLocal, engine, get_db
from app.ledger_service import (
    append_ledger_entry,
    confirm_ledger_entry,
    dispute_ledger_entry,
    to_ledger_entry_out,
    verify_ledger_chain,
)
from app.models import Jeweller, Karigar, LedgerEntry, Order, install_append_only_triggers
from app.schemas import (
    ApproveRequest,
    ConfirmRequest,
    ConsentRequest,
    DeliveryRiskOut,
    DisputeRequest,
    KarigarOut,
    LedgerEntryCreate,
    LedgerEntryOut,
    OrderCreate,
    OrderOut,
    ReconcileRequest,
    SeedResponse,
    SettlementOut,
    TrustRecordOut,
    VerifyResponse,
    VoiceParseRequest,
    VoiceParseResponse,
    WastageAnalysisOut,
)
from app.seed import seed_database
from app.trust_service import get_trust_record, update_share_consent
from app.voice_parser import parse_voice_transcript


_db_lock = threading.Lock()
_db_ready = False


def ensure_db_initialized() -> None:
    """Create tables, append-only triggers, and seed simulated demo data if empty."""
    global _db_ready
    if _db_ready:
        return
    with _db_lock:
        if _db_ready:
            return
        Base.metadata.create_all(bind=engine)
        install_append_only_triggers(engine)
        if os.getenv("SWARNASETU_AUTO_SEED", "true").lower() == "true":
            db = SessionLocal()
            try:
                if db.scalar(select(Jeweller).limit(1)) is None:
                    seed_database(db)
            finally:
                db.close()
        _db_ready = True


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_db_initialized()
    yield


app = FastAPI(
    title="SwarnaSetu API",
    description="Backend API for SwarnaSetu gold karigar job-work tracking & reconciliation (simulated demo data).",
    version="0.1.0",
    lifespan=lifespan,
)


@app.middleware("http")
async def _ensure_db_middleware(request: Request, call_next):
    ensure_db_initialized()
    return await call_next(request)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(
    _request: Request, exc: StarletteHTTPException
) -> JSONResponse:
    detail_str = exc.detail if isinstance(exc.detail, str) else str(exc.detail)
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": detail_str, "detail": detail_str},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    parts = [
        f"{'.'.join(str(loc) for loc in err.get('loc', []))}: {err.get('msg', 'invalid')}"
        for err in exc.errors()
    ]
    detail_str = "; ".join(parts) if parts else "Invalid request payload"
    return JSONResponse(
        status_code=422,
        content={"error": "Validation error", "detail": detail_str},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": "An unexpected error occurred",
        },
    )


api = APIRouter(prefix="/api")


@api.post("/demo/seed", response_model=SeedResponse)
def demo_seed(db: Session = Depends(get_db)) -> SeedResponse:
    seed_database(db)
    return SeedResponse(ok=True)


@api.get("/karigars", response_model=list[KarigarOut])
def list_karigars(db: Session = Depends(get_db)) -> list[Karigar]:
    return list(db.scalars(select(Karigar).order_by(Karigar.id.asc())).all())


@api.get("/orders", response_model=list[OrderOut])
def list_orders(
    karigar_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Order]:
    stmt = select(Order)
    if karigar_id:
        stmt = stmt.where(Order.karigar_id == karigar_id)
    stmt = stmt.order_by(Order.due_date.asc(), Order.id.asc())
    return list(db.scalars(stmt).all())


@api.post("/orders", response_model=OrderOut, status_code=201)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)) -> Order:
    karigar = db.get(Karigar, payload.karigar_id)
    if karigar is None:
        raise HTTPException(status_code=404, detail=f"Karigar {payload.karigar_id} not found")

    jeweller = db.scalar(select(Jeweller).limit(1))
    if jeweller is None:
        raise HTTPException(
            status_code=400,
            detail="No jeweller found; call POST /api/demo/seed first",
        )

    order = Order(
        id=f"ord-{uuid.uuid4().hex[:8]}",
        jeweller_id=jeweller.id,
        karigar_id=payload.karigar_id,
        customer_label=payload.customer_label,
        item=payload.item,
        due_date=payload.due_date,
        delivered_at=None,
        status="OPEN",
        issued_weight_mg=payload.issued_weight_mg,
        is_simulated=True,
    )
    db.add(order)
    db.flush()

    append_ledger_entry(
        db,
        order_id=order.id,
        karigar_id=payload.karigar_id,
        jeweller_id=jeweller.id,
        entry_type="ISSUE",
        gold_weight_mg=payload.issued_weight_mg,
        amount_inr=None,
        purity="22K",
        note=f"Initial gold issued for {order.item} ({order.customer_label})",
        created_by="jeweller",
        confirmed_by_jeweller=True,
        confirmed_by_karigar=False,
        status="PENDING",
        is_simulated=True,
    )

    db.commit()
    db.refresh(order)
    return order


@api.get("/ledger", response_model=list[LedgerEntryOut])
def list_ledger(
    karigar_id: Optional[str] = Query(default=None),
    order_id: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
) -> list[LedgerEntryOut]:
    stmt = select(LedgerEntry)
    if karigar_id:
        stmt = stmt.where(LedgerEntry.karigar_id == karigar_id)
    if order_id:
        stmt = stmt.where(LedgerEntry.order_id == order_id)
    stmt = stmt.order_by(LedgerEntry.created_at.asc(), LedgerEntry.seq.asc())
    entries = db.scalars(stmt).all()
    return [to_ledger_entry_out(e) for e in entries]


@api.post("/ledger/entries", response_model=LedgerEntryOut, status_code=201)
def create_ledger_entry(
    payload: LedgerEntryCreate,
    db: Session = Depends(get_db),
) -> LedgerEntryOut:
    order = db.get(Order, payload.order_id)
    if order is None:
        raise HTTPException(status_code=404, detail=f"Order {payload.order_id} not found")
    if order.karigar_id != payload.karigar_id:
        raise HTTPException(
            status_code=400,
            detail=f"Order {payload.order_id} belongs to {order.karigar_id}, not {payload.karigar_id}",
        )

    entry = append_ledger_entry(
        db,
        order_id=payload.order_id,
        karigar_id=payload.karigar_id,
        jeweller_id=order.jeweller_id,
        entry_type=payload.type,
        gold_weight_mg=payload.gold_weight_mg,
        amount_inr=payload.amount_inr,
        purity=payload.purity,
        note=payload.note,
        created_by=payload.created_by,
        is_simulated=True,
    )
    db.commit()
    db.refresh(entry)
    return to_ledger_entry_out(entry)


@api.post("/ledger/entries/{entry_id}/confirm", response_model=LedgerEntryOut)
def confirm_entry(
    entry_id: str,
    payload: ConfirmRequest,
    db: Session = Depends(get_db),
) -> LedgerEntryOut:
    entry = confirm_ledger_entry(db, entry_id, payload.party)
    return to_ledger_entry_out(entry)


@api.post("/ledger/entries/{entry_id}/dispute", response_model=LedgerEntryOut)
def dispute_entry(
    entry_id: str,
    payload: DisputeRequest,
    db: Session = Depends(get_db),
) -> LedgerEntryOut:
    entry = dispute_ledger_entry(
        db,
        entry_id,
        party=payload.party,
        reason=payload.reason,
        claimed_weight_mg=payload.claimed_weight_mg,
    )
    return to_ledger_entry_out(entry)


@api.get("/ledger/verify", response_model=VerifyResponse)
def verify_ledger(db: Session = Depends(get_db)) -> VerifyResponse:
    return verify_ledger_chain(db)


@api.post("/voice/parse", response_model=VoiceParseResponse)
def voice_parse(
    payload: VoiceParseRequest,
    db: Session = Depends(get_db),
) -> VoiceParseResponse:
    return parse_voice_transcript(
        db,
        transcript=payload.transcript,
        language=payload.language,
        karigar_id=payload.karigar_id,
    )


@api.get("/agents/wastage", response_model=WastageAnalysisOut)
def wastage_agent(
    karigar_id: str = Query(...),
    db: Session = Depends(get_db),
) -> WastageAnalysisOut:
    return analyze_wastage(db, karigar_id)


@api.get("/agents/delivery-risk", response_model=DeliveryRiskOut)
def delivery_risk_agent(
    order_id: str = Query(...),
    db: Session = Depends(get_db),
) -> DeliveryRiskOut:
    return assess_delivery_risk(db, order_id)


@api.post("/agents/dispute/reconcile", response_model=SettlementOut)
def dispute_reconcile_agent(
    payload: ReconcileRequest,
    db: Session = Depends(get_db),
) -> SettlementOut:
    return reconcile_order_dispute(db, payload.order_id)


@api.post("/settlements/{settlement_id}/approve", response_model=SettlementOut)
def settlement_approve(
    settlement_id: str,
    payload: ApproveRequest,
    db: Session = Depends(get_db),
) -> SettlementOut:
    return approve_settlement(db, settlement_id, payload.party)


@api.get("/karigars/{karigar_id}/trust-record", response_model=TrustRecordOut)
def karigar_trust_record(
    karigar_id: str,
    shared: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> TrustRecordOut:
    return get_trust_record(db, karigar_id, require_share_consent=shared)


@api.post("/karigars/{karigar_id}/consent", response_model=TrustRecordOut)
def karigar_consent(
    karigar_id: str,
    payload: ConsentRequest,
    db: Session = Depends(get_db),
) -> TrustRecordOut:
    return update_share_consent(db, karigar_id, payload.share)


app.include_router(api)
