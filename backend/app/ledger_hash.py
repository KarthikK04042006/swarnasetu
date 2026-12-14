"""Canonical JSON serialization and SHA-256 hash chaining for ledger entries."""

import hashlib
import json
from typing import Any

GENESIS_HASH = "0" * 64


def canonical_entry_payload(entry_fields: dict[str, Any]) -> str:
    """Return canonical JSON representation of immutable ledger entry fields."""
    payload = {
        "id": entry_fields["id"],
        "order_id": entry_fields["order_id"],
        "karigar_id": entry_fields["karigar_id"],
        "jeweller_id": entry_fields["jeweller_id"],
        "type": entry_fields["type"],
        "gold_weight_mg": int(entry_fields["gold_weight_mg"]),
        "amount_inr": (
            int(entry_fields["amount_inr"])
            if entry_fields.get("amount_inr") is not None
            else None
        ),
        "purity": entry_fields["purity"],
        "note": entry_fields["note"],
        "created_by": entry_fields["created_by"],
        "created_at": entry_fields["created_at"],
        "is_simulated": bool(entry_fields["is_simulated"]),
    }
    return json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )


def compute_entry_hash(prev_hash: str, entry_fields: dict[str, Any]) -> str:
    """Compute SHA-256 hex digest of prev_hash + canonical JSON of entry fields."""
    raw = prev_hash + canonical_entry_payload(entry_fields)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()

