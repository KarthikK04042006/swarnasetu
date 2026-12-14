"""Tests for Step 7: Multilingual voice parse endpoint (kn/hi/en, draft-only)."""


def test_voice_parse_multilingual_and_draft_only(client, monkeypatch):
    test_client, _ = client
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)

    before_count = len(test_client.get("/api/ledger").json())

    # Kannada transcript with Kannada script keywords
    kn_resp = test_client.post(
        "/api/voice/parse",
        json={
            "transcript": "ord-006 22K 20 ಗ್ರಾಂ ಕೊಟ್ಟೆ",
            "language": "kn",
            "karigar_id": "kar-1",
        },
    )
    assert kn_resp.status_code == 200
    kn = kn_resp.json()
    assert kn["draft"]["order_id"] == "ord-006"
    assert kn["draft"]["type"] == "RETURN"
    assert kn["draft"]["gold_weight_mg"] == 20000
    assert kn["draft"]["purity"] == "22K"
    assert kn["needs_clarification"] is False
    assert kn["clarification_question"] is None
    assert "ಗ್ರಾಂ" in kn["readback_text"]

    # Hindi transcript with number word
    hi_resp = test_client.post(
        "/api/voice/parse",
        json={
            "transcript": "बीस ग्राम 22 कैरेट सोना मिला",
            "language": "hi",
            "karigar_id": "kar-2",
        },
    )
    assert hi_resp.status_code == 200
    hi = hi_resp.json()
    assert hi["draft"]["type"] == "ISSUE"
    assert hi["draft"]["gold_weight_mg"] == 20000
    assert hi["draft"]["purity"] == "22K"
    assert "ग्राम" in hi["readback_text"]

    # Ambiguous English transcript -> low confidence & needs_clarification=True
    amb_resp = test_client.post(
        "/api/voice/parse",
        json={
            "transcript": "checked something today",
            "language": "en",
            "karigar_id": "kar-5",
        },
    )
    assert amb_resp.status_code == 200
    amb = amb_resp.json()
    assert amb["needs_clarification"] is True
    assert amb["clarification_question"] is not None
    assert amb["confidence"] < 0.7

    # Verify voice/parse never writes to the ledger
    after_count = len(test_client.get("/api/ledger").json())
    assert after_count == before_count

