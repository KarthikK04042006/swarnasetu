"""Deterministic simulated dataset seeder for SwarnaSetu (6-month history)."""

from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.db import Base, engine
from app.ledger_service import append_ledger_entry
from app.models import Jeweller, Karigar, Order, install_append_only_triggers


def _iso_dt(day_offset: int, hour: int = 10) -> str:
    base = datetime.now(timezone.utc).replace(hour=hour, minute=0, second=0, microsecond=0)
    dt = base + timedelta(days=day_offset)
    return dt.isoformat().replace("+00:00", "Z")


def _iso_date(day_offset: int) -> str:
    return (date.today() + timedelta(days=day_offset)).isoformat()


def seed_database(db: Session) -> None:
    """Reset the database and load realistic simulated demo data."""
    db.close()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    install_append_only_triggers(engine)

    jeweller = Jeweller(
        id="jew-1",
        name="Mahalakshmi Heritage Jewellers (Simulated)",
        is_simulated=True,
    )
    db.add(jeweller)

    karigars = [
        Karigar(
            id="kar-1",
            name="Ramesh Acharya",
            language="kn",
            phone_masked="XXXXXX4821",
            share_consent=True,
            is_simulated=True,
        ),
        Karigar(
            id="kar-2",
            name="Imran Khan",
            language="hi",
            phone_masked="XXXXXX7310",
            share_consent=True,
            is_simulated=True,
        ),
        Karigar(
            id="kar-3",
            name="Suresh Vishwakarma",
            language="hi",
            phone_masked="XXXXXX1954",
            share_consent=False,
            is_simulated=True,
        ),
        Karigar(
            id="kar-4",
            name="Manjunath Gowda",
            language="kn",
            phone_masked="XXXXXX6042",
            share_consent=False,
            is_simulated=True,
        ),
        Karigar(
            id="kar-5",
            name="Deepa Nair",
            language="en",
            phone_masked="XXXXXX8893",
            share_consent=True,
            is_simulated=True,
        ),
    ]
    db.add_all(karigars)
    db.flush()

    # 30 orders across 5 karigars spanning ~6 months (-175 days to +12 days).
    # Includes:
    # - kar-1: consistent ~1.8% wastage historically, then recent upward drift to ~4.1% on Bangles
    # - 2 LATE orders (ord-016 for kar-3, ord-029 for kar-5)
    # - 1 order with mismatched jeweller/karigar records for dispute demo (ord-024 for kar-4)
    # - Open high-workload, tight-deadline order for kar-3 (ord-018) -> HIGH delivery risk
    order_specs = [
        # --- kar-1: Ramesh Acharya (kn) - Bangles specialist with recent wastage drift ---
        ("ord-001", "kar-1", "Cust-101", "Bangles", -165, -167, "DELIVERED", 50000, 1.80, 0.90),
        ("ord-002", "kar-1", "Cust-102", "Bangles", -130, -132, "DELIVERED", 48000, 1.75, 0.95),
        ("ord-003", "kar-1", "Cust-103", "Necklace", -95, -96, "DELIVERED", 60000, 1.90, 0.85),
        ("ord-004", "kar-1", "Cust-104", "Bangles", -55, -56, "DELIVERED", 52000, 1.85, 0.90),
        ("ord-005", "kar-1", "Cust-105", "Bangles", -5, -6, "DELIVERED", 50000, 4.10, 1.50),  # Recent drift!
        ("ord-006", "kar-1", "Cust-106", "Bangles", 8, None, "OPEN", 45000, None, None),

        # --- kar-2: Imran Khan (hi) - Reliable high on-time Necklace/Chain artisan ---
        ("ord-007", "kar-2", "Cust-201", "Necklace", -170, -172, "DELIVERED", 65000, 2.30, 1.00),
        ("ord-008", "kar-2", "Cust-202", "Chain", -140, -141, "DELIVERED", 40000, 2.15, 0.85),
        ("ord-009", "kar-2", "Cust-203", "Necklace", -105, -106, "DELIVERED", 70000, 2.40, 1.10),
        ("ord-010", "kar-2", "Cust-204", "Chain", -70, -72, "DELIVERED", 42000, 2.25, 0.95),
        ("ord-011", "kar-2", "Cust-205", "Necklace", -25, -26, "DELIVERED", 58000, 2.35, 1.05),
        ("ord-012", "kar-2", "Cust-206", "Chain", 11, None, "OPEN", 36000, None, None),

        # --- kar-3: Suresh Vishwakarma (hi) - Late history + heavy open workload ---
        ("ord-013", "kar-3", "Cust-301", "Ring", -160, -161, "DELIVERED", 20000, 2.10, 0.80),
        ("ord-014", "kar-3", "Cust-302", "Bracelet", -120, -116, "DELIVERED", 38000, 2.20, 0.90),  # late delivery
        ("ord-015", "kar-3", "Cust-303", "Necklace", -80, -75, "DELIVERED", 55000, 2.05, 0.85),   # late delivery
        ("ord-016", "kar-3", "Cust-304", "Bangles", -6, None, "LATE", 54000, None, None),          # LATE order #1
        ("ord-017", "kar-3", "Cust-305", "Necklace", 5, None, "OPEN", 62000, None, None),
        ("ord-018", "kar-3", "Cust-306", "Bracelet", 2, None, "OPEN", 78000, None, None),         # High delivery risk

        # --- kar-4: Manjunath Gowda (kn) - Clean history + 1 mismatched disputed order ---
        ("ord-019", "kar-4", "Cust-401", "Earrings", -155, -157, "DELIVERED", 24000, 1.60, 0.75),
        ("ord-020", "kar-4", "Cust-402", "Earrings", -115, -117, "DELIVERED", 26000, 1.55, 0.80),
        ("ord-021", "kar-4", "Cust-403", "Ring", -75, -76, "DELIVERED", 18000, 1.65, 0.70),
        ("ord-022", "kar-4", "Cust-404", "Earrings", -35, -36, "DELIVERED", 28000, 1.60, 0.75),
        ("ord-023", "kar-4", "Cust-405", "Ring", 9, None, "OPEN", 22000, None, None),
        ("ord-024", "kar-4", "Cust-406", "Necklace", 4, None, "OPEN", 40000, None, None),          # Dispute demo order

        # --- kar-5: Deepa Nair (en) - Clean precision + 1 late order ---
        ("ord-025", "kar-5", "Cust-501", "Pendant", -150, -152, "DELIVERED", 30000, 1.95, 0.85),
        ("ord-026", "kar-5", "Cust-502", "Chain", -110, -112, "DELIVERED", 35000, 2.00, 0.90),
        ("ord-027", "kar-5", "Cust-503", "Pendant", -65, -67, "DELIVERED", 32000, 1.90, 0.85),
        ("ord-028", "kar-5", "Cust-504", "Earrings", -20, -21, "DELIVERED", 25000, 2.05, 0.80),
        ("ord-029", "kar-5", "Cust-505", "Chain", -4, None, "LATE", 44000, None, None),            # LATE order #2
        ("ord-030", "kar-5", "Cust-506", "Pendant", 7, None, "OPEN", 29000, None, None),
    ]

    entry_counter = 1

    def next_entry_id() -> str:
        nonlocal entry_counter
        eid = f"led-{entry_counter:04d}"
        entry_counter += 1
        return eid

    for (
        ord_id,
        kar_id,
        cust_label,
        item,
        due_off,
        deliv_off,
        status,
        issued_mg,
        wastage_pct,
        scrap_pct,
    ) in order_specs:
        order = Order(
            id=ord_id,
            jeweller_id=jeweller.id,
            karigar_id=kar_id,
            customer_label=cust_label,
            item=item,
            due_date=_iso_date(due_off),
            delivered_at=_iso_date(deliv_off) if deliv_off is not None else None,
            status=status,
            issued_weight_mg=issued_mg,
            is_simulated=True,
        )
        db.add(order)
        db.flush()

        issue_day = due_off - 14
        is_pending_issue = ord_id in ("ord-006", "ord-012")
        append_ledger_entry(
            db,
            entry_id=next_entry_id(),
            order_id=ord_id,
            karigar_id=kar_id,
            jeweller_id=jeweller.id,
            entry_type="ISSUE",
            gold_weight_mg=issued_mg,
            amount_inr=None,
            purity="22K",
            note=f"Issued 22K gold for {item}",
            created_by="jeweller",
            created_at=_iso_dt(issue_day, 10),
            confirmed_by_jeweller=True,
            confirmed_by_karigar=not is_pending_issue,
            status="PENDING" if is_pending_issue else "CONFIRMED",
            is_simulated=True,
        )

        if ord_id == "ord-024":
            # Mismatched jeweller vs karigar records for dispute demo:
            # 1) Jeweller logged RETURN of 37,500 mg; karigar disputed and claimed 38,200 mg.
            append_ledger_entry(
                db,
                entry_id=next_entry_id(),
                order_id=ord_id,
                karigar_id=kar_id,
                jeweller_id=jeweller.id,
                entry_type="RETURN",
                gold_weight_mg=37500,
                amount_inr=None,
                purity="22K",
                note="Finished Necklace return weighed at counter",
                created_by="jeweller",
                created_at=_iso_dt(due_off - 2, 16),
                confirmed_by_jeweller=True,
                confirmed_by_karigar=False,
                status="DISPUTED",
                disputed_by="karigar",
                dispute_reason="Scale at workshop recorded 38.20g (38200 mg) before polish deduction",
                claimed_weight_mg=38200,
                is_simulated=True,
            )
            # 2) Karigar logged SCRAP of 950 mg awaiting jeweller confirmation.
            append_ledger_entry(
                db,
                entry_id=next_entry_id(),
                order_id=ord_id,
                karigar_id=kar_id,
                jeweller_id=jeweller.id,
                entry_type="SCRAP",
                gold_weight_mg=950,
                amount_inr=None,
                purity="22K",
                note="Filing dust and scrap returned in pouch",
                created_by="karigar",
                created_at=_iso_dt(due_off - 2, 17),
                confirmed_by_jeweller=False,
                confirmed_by_karigar=True,
                status="PENDING",
                is_simulated=True,
            )
        elif status == "DELIVERED" and wastage_pct is not None and scrap_pct is not None:
            scrap_mg = round(issued_mg * (scrap_pct / 100.0))
            wastage_mg = round(issued_mg * (wastage_pct / 100.0))
            returned_mg = issued_mg - scrap_mg - wastage_mg
            ret_day = deliv_off if deliv_off is not None else due_off

            append_ledger_entry(
                db,
                entry_id=next_entry_id(),
                order_id=ord_id,
                karigar_id=kar_id,
                jeweller_id=jeweller.id,
                entry_type="RETURN",
                gold_weight_mg=returned_mg,
                amount_inr=None,
                purity="22K",
                note=f"Completed {item} returned",
                created_by="karigar",
                created_at=_iso_dt(ret_day, 15),
                confirmed_by_jeweller=True,
                confirmed_by_karigar=True,
                status="CONFIRMED",
                is_simulated=True,
            )
            append_ledger_entry(
                db,
                entry_id=next_entry_id(),
                order_id=ord_id,
                karigar_id=kar_id,
                jeweller_id=jeweller.id,
                entry_type="SCRAP",
                gold_weight_mg=scrap_mg,
                amount_inr=None,
                purity="22K",
                note=f"Scrap and filings from {item}",
                created_by="karigar",
                created_at=_iso_dt(ret_day, 16),
                confirmed_by_jeweller=True,
                confirmed_by_karigar=True,
                status="CONFIRMED",
                is_simulated=True,
            )
            making_charge_inr = max(1500, int((issued_mg / 1000) * 180))
            append_ledger_entry(
                db,
                entry_id=next_entry_id(),
                order_id=ord_id,
                karigar_id=kar_id,
                jeweller_id=jeweller.id,
                entry_type="PAYMENT",
                gold_weight_mg=0,
                amount_inr=making_charge_inr,
                purity="22K",
                note=f"Making charges for {item}",
                created_by="jeweller",
                created_at=_iso_dt(ret_day, 18),
                confirmed_by_jeweller=True,
                confirmed_by_karigar=True,
                status="CONFIRMED",
                is_simulated=True,
            )

    db.commit()

