"""Tests for Step 6: Dispute-reconciliation agent and dual settlement approval."""


def test_dispute_reconciliation_and_dual_approval(client):
    test_client, _ = client

    # ord-024 is seeded with mismatched jeweller (37500 mg) and karigar (38200 + 950 mg) records
    rec_resp = test_client.post(
        "/api/agents/dispute/reconcile",
        json={"order_id": "ord-024"},
    )
    assert rec_resp.status_code == 200
    data = rec_resp.json()
    assert data["order_id"] == "ord-024"
    assert data["jeweller_total_mg"] == 37500
    assert data["karigar_total_mg"] == 39150
    assert len(data["diffs"]) == 2
    assert data["proposed_adjustment_mg"] == 825
    assert data["status"] == "PROPOSED"
    assert data["approvals"] == {"jeweller": False, "karigar": False}
    assert "ord-024" in data["rationale"]

    stl_id = data["settlement_id"]

    # First party approval keeps status PROPOSED
    app1 = test_client.post(
        f"/api/settlements/{stl_id}/approve",
        json={"party": "jeweller"},
    )
    assert app1.status_code == 200
    assert app1.json()["status"] == "PROPOSED"
    assert app1.json()["approvals"] == {"jeweller": True, "karigar": False}

    # Capture disputed entry hash before settlement
    before_entries = test_client.get("/api/ledger", params={"order_id": "ord-024"}).json()
    disputed_before = [e for e in before_entries if e["status"] == "DISPUTED"]
    assert len(disputed_before) == 1
    disputed_id = disputed_before[0]["id"]
    disputed_hash = disputed_before[0]["hash"]

    # Second party approval transitions status to SETTLED
    app2 = test_client.post(
        f"/api/settlements/{stl_id}/approve",
        json={"party": "karigar"},
    )
    assert app2.status_code == 200
    assert app2.json()["status"] == "SETTLED"
    assert app2.json()["approvals"] == {"jeweller": True, "karigar": True}

    # Underlying DISPUTED entry becomes CONFIRMED in status table without altering hash
    after_entries = test_client.get("/api/ledger", params={"order_id": "ord-024"}).json()
    resolved = [e for e in after_entries if e["id"] == disputed_id][0]
    assert resolved["status"] == "CONFIRMED"
    assert resolved["confirmed_by_jeweller"] is True
    assert resolved["confirmed_by_karigar"] is True
    assert resolved["hash"] == disputed_hash

    # Hash chain still verifies cleanly
    verify = test_client.get("/api/ledger/verify")
    assert verify.status_code == 200
    assert verify.json() == {"valid": True, "broken_at_entry_id": None}

