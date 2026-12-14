"""Tests for Step 5: Delivery-risk scoring agent."""


def test_delivery_risk_distinguishes_high_and_low_risk_orders(client):
    test_client, _ = client

    # ord-018: kar-3, due in 2 days, heavy open workload, low on-time rate -> HIGH
    high_resp = test_client.get("/api/agents/delivery-risk", params={"order_id": "ord-018"})
    assert high_resp.status_code == 200
    high = high_resp.json()
    assert high["order_id"] == "ord-018"
    assert high["level"] == "HIGH"
    assert 0.70 <= high["risk_score"] <= 1.0
    assert high["days_to_due"] == 2
    assert len(high["reasons"]) >= 3

    # ord-012: kar-2, due in 11 days, light workload, 100% on-time rate -> LOW
    low_resp = test_client.get("/api/agents/delivery-risk", params={"order_id": "ord-012"})
    assert low_resp.status_code == 200
    low = low_resp.json()
    assert low["order_id"] == "ord-012"
    assert low["level"] == "LOW"
    assert 0.0 <= low["risk_score"] < 0.35
    assert low["days_to_due"] == 11
    assert low["risk_score"] < high["risk_score"]

