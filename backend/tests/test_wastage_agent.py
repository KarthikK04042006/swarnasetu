"""Tests for Step 4: Wastage anomaly detection agent."""


def test_wastage_agent_flags_drift_missed_by_fixed_rule(client):
    test_client, _ = client

    # kar-1 has ~1.8% baseline and recent 4.1% drift (below 5% rule, flagged by ML)
    resp = test_client.get("/api/agents/wastage", params={"karigar_id": "kar-1"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["karigar_id"] == "kar-1"
    assert data["baseline_pct"] < 2.2
    assert 3.5 <= data["current_pct"] <= 4.5
    assert data["z_score"] >= 2.5
    assert data["flagged"] is True
    assert data["rule_baseline_flagged"] is False
    assert 0.0 <= data["confidence"] <= 1.0
    assert "baseline" in data["explanation"].lower()
    # Non-accusatory check
    lower_exp = data["explanation"].lower()
    for accusatory_word in ("steal", "theft", "fraud", "guilty", "dishonest"):
        assert accusatory_word not in lower_exp

    # kar-2 has steady ~2.3% wastage -> not flagged
    resp_ok = test_client.get("/api/agents/wastage", params={"karigar_id": "kar-2"})
    assert resp_ok.status_code == 200
    data_ok = resp_ok.json()
    assert data_ok["flagged"] is False
    assert data_ok["rule_baseline_flagged"] is False

