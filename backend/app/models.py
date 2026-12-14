"""SQLAlchemy ORM models for SwarnaSetu."""

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Jeweller(Base):
    __tablename__ = "jewellers"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Karigar(Base):
    __tablename__ = "karigars"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    language: Mapped[str] = mapped_column(String(8), nullable=False)
    phone_masked: Mapped[str] = mapped_column(String(32), nullable=False)
    share_consent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    jeweller_id: Mapped[str] = mapped_column(ForeignKey("jewellers.id"), nullable=False)
    karigar_id: Mapped[str] = mapped_column(ForeignKey("karigars.id"), nullable=False)
    customer_label: Mapped[str] = mapped_column(String(200), nullable=False)
    item: Mapped[str] = mapped_column(String(120), nullable=False)
    due_date: Mapped[str] = mapped_column(String(32), nullable=False)
    delivered_at: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="OPEN")
    issued_weight_mg: Mapped[int] = mapped_column(Integer, nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class LedgerEntry(Base):
    """Append-only, hash-chained ledger entry. Never updated or deleted."""

    __tablename__ = "ledger_entries"

    seq: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    order_id: Mapped[str] = mapped_column(ForeignKey("orders.id"), nullable=False, index=True)
    karigar_id: Mapped[str] = mapped_column(ForeignKey("karigars.id"), nullable=False, index=True)
    jeweller_id: Mapped[str] = mapped_column(ForeignKey("jewellers.id"), nullable=False)
    type: Mapped[str] = mapped_column(String(16), nullable=False)
    gold_weight_mg: Mapped[int] = mapped_column(Integer, nullable=False)
    amount_inr: Mapped[int | None] = mapped_column(Integer, nullable=True)
    purity: Mapped[str] = mapped_column(String(16), nullable=False)
    note: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_by: Mapped[str] = mapped_column(String(16), nullable=False)
    prev_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    hash: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    status_record: Mapped["LedgerEntryStatus"] = relationship(
        back_populates="entry",
        uselist=False,
        lazy="joined",
    )


class LedgerEntryStatus(Base):
    """Mutable confirmation and dispute state stored separately from hashed content."""

    __tablename__ = "ledger_entry_statuses"

    entry_id: Mapped[str] = mapped_column(
        ForeignKey("ledger_entries.id"),
        primary_key=True,
    )
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="PENDING")
    confirmed_by_jeweller: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    confirmed_by_karigar: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    disputed_by: Mapped[str | None] = mapped_column(String(16), nullable=True)
    dispute_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    claimed_weight_mg: Mapped[int | None] = mapped_column(Integer, nullable=True)
    updated_at: Mapped[str] = mapped_column(String(64), nullable=False)

    entry: Mapped[LedgerEntry] = relationship(back_populates="status_record")


class Settlement(Base):
    """Proposed or settled dispute reconciliation for an order."""

    __tablename__ = "settlements"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    order_id: Mapped[str] = mapped_column(ForeignKey("orders.id"), nullable=False, index=True)
    jeweller_total_mg: Mapped[int] = mapped_column(Integer, nullable=False)
    karigar_total_mg: Mapped[int] = mapped_column(Integer, nullable=False)
    diffs_json: Mapped[str] = mapped_column(Text, nullable=False)
    proposed_adjustment_mg: Mapped[int] = mapped_column(Integer, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    approved_by_jeweller: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    approved_by_karigar: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="PROPOSED")
    created_at: Mapped[str] = mapped_column(String(64), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


@event.listens_for(LedgerEntry, "before_update")
def _forbid_ledger_update(_mapper, _connection, _target) -> None:
    raise ValueError("LedgerEntry is append-only and cannot be updated")


@event.listens_for(LedgerEntry, "before_delete")
def _forbid_ledger_delete(_mapper, _connection, _target) -> None:
    raise ValueError("LedgerEntry is append-only and cannot be deleted")


def install_append_only_triggers(target_engine: Engine) -> None:
    """Install SQLite triggers preventing UPDATE or DELETE on ledger_entries."""
    with target_engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TRIGGER IF NOT EXISTS prevent_ledger_entries_update "
                "BEFORE UPDATE ON ledger_entries "
                "BEGIN "
                "SELECT RAISE(ABORT, 'ledger_entries is append-only'); "
                "END;"
            )
        )
        conn.execute(
            text(
                "CREATE TRIGGER IF NOT EXISTS prevent_ledger_entries_delete "
                "BEFORE DELETE ON ledger_entries "
                "BEGIN "
                "SELECT RAISE(ABORT, 'ledger_entries is append-only'); "
                "END;"
            )
        )

