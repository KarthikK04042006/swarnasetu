"""Tests for Steps 1-3: seed data, hash-chained append-only ledger, dual confirmation, and disputes."""

import sqlite3
import pytest


def test_seed_creates_expected_demo_data(client):
    test_client, _ = client

    karigars = test_client.get("/api/karigars").json()
    assert len(karigars) == 5
    langs = {k["language"] for k in karigars}
    assert langs == {"kn", "hi", "en"}

    orders = test_client.get("/api/orders").json()
    assert len(orders) == 30
    late_orders = [o for o in orders if o["status"] == "LATE"]
    assert len(late_orders) == 2

    ledger = test_client.get("/api/ledger").json()
    assert len(ledger) >= 90
    assert all(entry["is_simulated"] is True for entry in ledger)
    disputed = [e for e in ledger if e["status"] == "DISPUTED"]
    assert len(disputed) == 1
    assert disputed[0]["order_id"] == "ord-024"

    pending_issues = [
        e
        for e in ledger
        if e["type"] == "ISSUE" and e["status"] == "PENDING" and e["created_by"] == "jeweller"
    ]
    assert len(pending_issues) >= 2
    assert {e["karigar_id"] for e in pending_issues} >= {"kar-1", "kar-2"}
    assert all(
        e["confirmed_by_jeweller"] is True and e["confirmed_by_karigar"] is False
        for e in pending_issues
    )


def test_create_order_creates_pending_issue_ledger_entry(client):
    test_client, _ = client

    order_resp = test_client.post(
        "/api/orders",
        json={
            "karigar_id": "kar-1",
            "customer_label": "Cust-PendingTest",
            "item": "Chain",
            "due_date": "2026-12-30",
            "issued_weight_mg": 32000,
        },
    )
    assert order_resp.status_code == 201
    order = order_resp.json()
    assert set(order.keys()) == {
        "id",
        "jeweller_id",
        "karigar_id",
        "customer_label",
        "item",
        "due_date",
        "status",
        "issued_weight_mg",
    }

    entries = test_client.get("/api/ledger", params={"order_id": order["id"]}).json()
    assert len(entries) == 1
    issue = entries[0]
    assert issue["type"] == "ISSUE"
    assert issue["gold_weight_mg"] == 32000
    assert issue["status"] == "PENDING"
    assert issue["created_by"] == "jeweller"
    assert issue["confirmed_by_jeweller"] is True
    assert issue["confirmed_by_karigar"] is False
    assert issue["is_simulated"] is True
    assert test_client.get("/api/ledger/verify").json() == {
        "valid": True,
        "broken_at_entry_id": None,
    }


def test_ledger_verify_and_tamper_detection(client):
    test_client, db_file = client

    verify_ok = test_client.get("/api/ledger/verify")
    assert verify_ok.status_code == 200
    assert verify_ok.json() == {"valid": True, "broken_at_entry_id": None}

    # Confirm append-only trigger blocks direct SQL update
    conn = sqlite3.connect(db_file)
    try:
        with pytest.raises(sqlite3.IntegrityError, match="append-only"):
            conn.execute("UPDATE ledger_entries SET gold_weight_mg = 99999 WHERE id = 'led-0002'")

        # Simulate an attacker bypassing triggers at storage level to test hash detection
        conn.execute("DROP TRIGGER prevent_ledger_entries_update")
        conn.execute("UPDATE ledger_entries SET gold_weight_mg = 99999 WHERE id = 'led-0002'")
        conn.commit()
    finally:
        conn.close()

    verify_broken = test_client.get("/api/ledger/verify")
    assert verify_broken.status_code == 200
    assert verify_broken.json() == {"valid": False, "broken_at_entry_id": "led-0002"}


def test_dual_confirmation_and_dispute_workflow(client):
    test_client, _ = client

    # Creator is jeweller -> jeweller auto-confirmed, status PENDING
    create_resp = test_client.post(
        "/api/ledger/entries",
        json={
            "order_id": "ord-006",
            "karigar_id": "kar-1",
            "type": "RETURN",
            "gold_weight_mg": 20000,
            "purity": "22K",
            "note": "Partial bangles batch",
            "created_by": "jeweller",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    assert created["status"] == "PENDING"
    assert created["confirmed_by_jeweller"] is True
    assert created["confirmed_by_karigar"] is False
    assert created["amount_inr"] is None

    # Confirming by same party keeps status PENDING
    reconfirm_resp = test_client.post(
        f"/api/ledger/entries/{created['id']}/confirm",
        json={"party": "jeweller"},
    )
    assert reconfirm_resp.status_code == 200
    assert reconfirm_resp.json()["status"] == "PENDING"

    # Confirming by karigar transitions to CONFIRMED without altering hash
    confirm_resp = test_client.post(
        f"/api/ledger/entries/{created['id']}/confirm",
        json={"party": "karigar"},
    )
    assert confirm_resp.status_code == 200
    confirmed = confirm_resp.json()
    assert confirmed["status"] == "CONFIRMED"
    assert confirmed["confirmed_by_jeweller"] is True
    assert confirmed["confirmed_by_karigar"] is True
    assert confirmed["hash"] == created["hash"]

    # Ledger chain remains valid after status changes
    assert test_client.get("/api/ledger/verify").json() == {
        "valid": True,
        "broken_at_entry_id": None,
    }

    # Test dispute workflow on another entry
    create_resp2 = test_client.post(
        "/api/ledger/entries",
        json={
            "order_id": "ord-006",
            "karigar_id": "kar-1",
            "type": "SCRAP",
            "gold_weight_mg": 500,
            "purity": "22K",
            "note": "Scrap weight",
            "created_by": "karigar",
        },
    )
    assert create_resp2.status_code == 201
    entry2 = create_resp2.json()
    assert entry2["confirmed_by_karigar"] is True
    assert entry2["confirmed_by_jeweller"] is False

    dispute_resp = test_client.post(
        f"/api/ledger/entries/{entry2['id']}/dispute",
        json={
            "party": "jeweller",
            "reason": "Measured 420 mg at jeweller counter",
            "claimed_weight_mg": 420,
        },
    )
    assert dispute_resp.status_code == 200
    disputed = dispute_resp.json()
    assert disputed["status"] == "DISPUTED"
    assert disputed["hash"] == entry2["hash"]

    # Confirming a disputed entry is rejected with standard error shape
    blocked = test_client.post(
        f"/api/ledger/entries/{entry2['id']}/confirm",
        json={"party": "jeweller"},
    )
    assert blocked.status_code == 409
    assert "error" in blocked.json()
