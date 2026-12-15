"""Wastage anomaly detection agent using Isolation Forest + z-score vs fixed rule baseline."""

from statistics import mean, stdev

import numpy as np
from fastapi import HTTPException
from sklearn.ensemble import IsolationForest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Karigar, LedgerEntry, Order
from app.schemas import WastageAnalysisOut

RULE_FIXED_THRESHOLD_PCT = 5.0
MIN_STD_FLOOR_PCT = 0.15


def analyze_wastage(db: Session, karigar_id: str) -> WastageAnalysisOut:
    """Compute per-karigar, per-item-type wastage and compare ML anomaly vs fixed rule."""
    karigar = db.get(Karigar, karigar_id)
    if karigar is None:
        raise HTTPException(status_code=404, detail=f"Karigar {karigar_id} not found")

    orders = db.scalars(
        select(Order)
        .where(Order.karigar_id == karigar_id)
        .order_by(Order.due_date.asc(), Order.id.asc())
    ).all()

    observations: list[tuple[str, float]] = []
    for order in orders:
        entries = db.scalars(
            select(LedgerEntry).where(LedgerEntry.order_id == order.id)
        ).all()
        confirmed_issues = [
            e for e in entries
            if e.type == "ISSUE" and e.status_record.status == "CONFIRMED"
        ]
        return_entries = [e for e in entries if e.type == "RETURN"]
        confirmed_returns = [
            e for e in return_entries if e.status_record.status == "CONFIRMED"
        ]
        has_incomplete_return = any(
            e.status_record.status in ("PENDING", "DISPUTED") for e in return_entries
        )
        if not confirmed_issues or not confirmed_returns or has_incomplete_return:
            continue

        confirmed_scrap = [
            e for e in entries
            if e.type == "SCRAP" and e.status_record.status == "CONFIRMED"
        ]
        issued = sum(e.gold_weight_mg for e in confirmed_issues)
        returned = sum(e.gold_weight_mg for e in confirmed_returns)
        scrap = sum(e.gold_weight_mg for e in confirmed_scrap)
        if issued > 0:
            wastage_pct = ((issued - returned - scrap) / issued) * 100.0
            observations.append((order.item, max(0.0, wastage_pct)))

    if not observations:
        return WastageAnalysisOut(
            karigar_id=karigar_id,
            baseline_pct=0.0,
            current_pct=0.0,
            z_score=0.0,
            flagged=False,
            rule_baseline_flagged=False,
            method="isolation_forest+z_score",
            explanation=(
                "No completed return and scrap records are available yet for this karigar "
                "to establish a wastage baseline."
            ),
            confidence=0.2,
        )

    latest_item, current_pct = observations[-1]
    prior_same_item = [w for item, w in observations[:-1] if item == latest_item]
    prior_all = [w for _, w in observations[:-1]]

    if len(prior_same_item) >= 2:
        history = prior_same_item
        scope_label = f"{latest_item} history"
    elif prior_all:
        history = prior_all
        scope_label = "overall karigar history"
    else:
        history = [current_pct]
        scope_label = "single observation"

    baseline_pct = float(mean(history))
    spread = stdev(history) if len(history) >= 2 else 0.0
    effective_std = max(spread, MIN_STD_FLOOR_PCT)
    z_score = (current_pct - baseline_pct) / effective_std

    iforest_anomaly = False
    if len(history) >= 3:
        train_arr = np.array(history, dtype=float).reshape(-1, 1)
        model = IsolationForest(contamination=0.1, random_state=42)
        model.fit(train_arr)
        pred = int(model.predict(np.array([[current_pct]], dtype=float))[0])
        iforest_anomaly = pred == -1

    rule_baseline_flagged = current_pct > RULE_FIXED_THRESHOLD_PCT
    flagged = (current_pct > baseline_pct) and (z_score >= 2.5 or iforest_anomaly)

    confidence = min(
        0.98,
        max(0.25, 0.50 + 0.06 * len(history) + min(0.25, abs(z_score) * 0.025)),
    )

    if flagged and not rule_baseline_flagged:
        explanation = (
            f"Recent wastage ({current_pct:.2f}%) on {latest_item} is {z_score:.1f} standard "
            f"deviations above this karigar's {scope_label} baseline ({baseline_pct:.2f}%), "
            f"while remaining below the {RULE_FIXED_THRESHOLD_PCT:.1f}% fixed rule threshold. "
            "Recommend a routine weight and process calibration check."
        )
    elif flagged and rule_baseline_flagged:
        explanation = (
            f"Recent wastage ({current_pct:.2f}%) on {latest_item} exceeds both this karigar's "
            f"{scope_label} baseline ({baseline_pct:.2f}%) and the {RULE_FIXED_THRESHOLD_PCT:.1f}% "
            "fixed rule threshold. Recommend reviewing filing recovery and scale calibration together."
        )
    else:
        explanation = (
            f"Recent wastage ({current_pct:.2f}%) on {latest_item} is consistent with this "
            f"karigar's {scope_label} baseline ({baseline_pct:.2f}%). No unusual drift observed."
        )

    return WastageAnalysisOut(
        karigar_id=karigar_id,
        baseline_pct=round(baseline_pct, 2),
        current_pct=round(current_pct, 2),
        z_score=round(z_score, 2),
        flagged=bool(flagged),
        rule_baseline_flagged=bool(rule_baseline_flagged),
        method="isolation_forest+z_score",
        explanation=explanation,
        confidence=round(confidence, 2),
    )

