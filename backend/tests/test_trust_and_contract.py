"""Tests for Steps 8-9: Trust record, consent enforcement, CORS, error shapes, and contract shapes."""


def test_trust_record_and_consent_gate(client):
    test_client, _ = client

    # kar-3 is seeded with share_consent=False
    rec_hidden = test_client.get("/api/karigars/kar-3/trust-record")
    assert rec_hidden.status_code == 200
    body = rec_hidden.json()
    assert body["karigar_id"] == "kar-3"
    assert body["share_consent"] is False
    assert set(body.keys()) == {
        "karigar_id",
        "orders_delivered",
        "on_time_rate",
        "dispute_rate",
        "avg_wastage_pct",
        "share_consent",
    }

    # Shared external view is blocked when share_consent=False
    blocked = test_client.get("/api/karigars/kar-3/trust-record", params={"shared": "true"})
    assert blocked.status_code == 403
    assert "error" in blocked.json()

    # Grant consent -> share_consent becomes True and shared view succeeds
    grant = test_client.post("/api/karigars/kar-3/consent", json={"share": True})
    assert grant.status_code == 200
    assert grant.json()["share_consent"] is True

    allowed = test_client.get("/api/karigars/kar-3/trust-record", params={"shared": "true"})
    assert allowed.status_code == 200
    assert allowed.json()["share_consent"] is True

    # Revoke consent -> back to False
    revoke = test_client.post("/api/karigars/kar-3/consent", json={"share": False})
    assert revoke.status_code == 200
    assert revoke.json()["share_consent"] is False


def test_contract_shapes_orders_payment_cors_and_errors(client):
    test_client, _ = client

    # CORS check for all local Vite dev origins including preflight OPTIONS
    for origin in (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ):
        cors_resp = test_client.get("/api/karigars", headers={"Origin": origin})
        assert cors_resp.status_code == 200
        assert cors_resp.headers.get("access-control-allow-origin") == origin

        preflight = test_client.options(
            "/api/ledger/entries",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == origin

    karigar = cors_resp.json()[0]
    assert set(karigar.keys()) == {"id", "name", "language", "phone_masked"}

    # POST /api/orders shape
    order_resp = test_client.post(
        "/api/orders",
        json={
            "karigar_id": "kar-1",
            "customer_label": "Cust-999",
            "item": "Bracelet",
            "due_date": "2026-12-28",
            "issued_weight_mg": 25000,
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
    assert order["status"] == "OPEN"

    # Filtered GET /api/orders?karigar_id=
    filtered_orders = test_client.get("/api/orders", params={"karigar_id": "kar-1"}).json()
    assert all(o["karigar_id"] == "kar-1" for o in filtered_orders)

    # PAYMENT ledger entry allows amount_inr and gold_weight_mg=0
    pay_resp = test_client.post(
        "/api/ledger/entries",
        json={
            "order_id": order["id"],
            "karigar_id": "kar-1",
            "type": "PAYMENT",
            "gold_weight_mg": 0,
            "amount_inr": 4500,
            "purity": "22K",
            "note": "Advance making charge",
            "created_by": "jeweller",
        },
    )
    assert pay_resp.status_code == 201
    pay = pay_resp.json()
    assert pay["amount_inr"] == 4500
    assert set(pay.keys()) == {
        "id",
        "order_id",
        "karigar_id",
        "jeweller_id",
        "type",
        "gold_weight_mg",
        "amount_inr",
        "purity",
        "note",
        "created_by",
        "status",
        "confirmed_by_jeweller",
        "confirmed_by_karigar",
        "prev_hash",
        "hash",
        "created_at",
        "is_simulated",
    }

    # Standard error shape {error, detail} for 404, unknown route, and 422 validation errors
    not_found = test_client.get("/api/agents/delivery-risk", params={"order_id": "ord-does-not-exist"})
    assert not_found.status_code == 404
    err = not_found.json()
    assert "error" in err and "detail" in err
    assert isinstance(err["error"], str)

    unknown_route = test_client.get("/api/does-not-exist")
    assert unknown_route.status_code == 404
    assert set(unknown_route.json().keys()) >= {"error", "detail"}

    bad_payload = test_client.post("/api/orders", json={"karigar_id": "kar-1"})
    assert bad_payload.status_code == 422
    bad_json = bad_payload.json()
    assert bad_json["error"] == "Validation error"
    assert isinstance(bad_json["detail"], str)
    assert "Traceback" not in bad_json["detail"]

