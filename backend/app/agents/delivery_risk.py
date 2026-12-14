"""Delivery-risk scoring agent using LogisticRegression trained on historical orders."""

from datetime import date
import math

import numpy as np
from fastapi import HTTPException
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Order
from app.schemas import DeliveryRiskOut


def _parse_date(date_str: str) -> date:
    return date.fromisoformat(date_str[:10])


def _is_order_on_time(order: Order) -> bool:
    if order.status == "LATE":
        return False
    if order.status == "DELIVERED":
        if order.delivered_at is None:
            return True
        return _parse_date(order.delivered_at) <= _parse_date(order.due_date)
    return True


def _karigar_on_time_stats(orders: list[Order]) -> tuple[float, int, int]:
    closed = [o for o in orders if o.status in ("DELIVERED", "LATE")]
    if not closed:
        return 1.0, 0, 0
    on_time_count = sum(1 for o in closed if _is_order_on_time(o))
    return on_time_count / len(closed), on_time_count, len(closed)


def _fallback_sigmoid(days_to_due: int, workload_g: float, on_time_rate: float) -> float:
    # Higher score when days_to_due is low/negative, workload is heavy, or on-time rate is low.
    z = (
        -0.25 * days_to_due
        + 0.015 * workload_g
        + 2.8 * (1.0 - on_time_rate)
        - 1.2
    )
    return 1.0 / (1.0 + math.exp(-max(-20.0, min(20.0, z))))


def assess_delivery_risk(db: Session, order_id: str) -> DeliveryRiskOut:
    """Estimate delivery delay probability from due window, open workload, and on-time history."""
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=404, detail=f"Order {order_id} not found")

    today = date.today()
    due_d = _parse_date(order.due_date)
    days_to_due = (due_d - today).days

    all_orders = list(db.scalars(select(Order)).all())
    karigar_orders = [o for o in all_orders if o.karigar_id == order.karigar_id]
    open_orders = [o for o in karigar_orders if o.status in ("OPEN", "LATE")]
    open_workload_mg = sum(o.issued_weight_mg for o in open_orders)
    workload_g = open_workload_mg / 1000.0

    on_time_rate, on_time_count, total_closed = _karigar_on_time_stats(karigar_orders)

    # Build training set from closed (DELIVERED/LATE) orders across all karigars.
    orders_by_karigar: dict[str, list[Order]] = {}
    for o in all_orders:
        orders_by_karigar.setdefault(o.karigar_id, []).append(o)

    X_rows: list[list[float]] = []
    y_rows: list[int] = []
    for o in all_orders:
        if o.status not in ("DELIVERED", "LATE"):
            continue
        k_rate, _, _ = _karigar_on_time_stats(orders_by_karigar[o.karigar_id])
        o_due = _parse_date(o.due_date)
        if o.status == "DELIVERED" and o.delivered_at is not None:
            margin_days = (o_due - _parse_date(o.delivered_at)).days
        elif o.status == "LATE":
            margin_days = (o_due - today).days
        else:
            margin_days = 3
        X_rows.append([float(margin_days), o.issued_weight_mg / 1000.0, 1.0 - k_rate])
        y_rows.append(0 if _is_order_on_time(o) else 1)

    if len(set(y_rows)) >= 2 and len(X_rows) >= 6:
        X = np.array(X_rows, dtype=float)
        y = np.array(y_rows, dtype=int)
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        clf = LogisticRegression(random_state=42)
        clf.fit(X_scaled, y)
        target_margin = float(days_to_due) - (workload_g / 25.0)
        target_scaled = scaler.transform(
            np.array([[target_margin, workload_g, 1.0 - on_time_rate]], dtype=float)
        )
        ml_prob = float(clf.predict_proba(target_scaled)[0][1])
        heuristic_prob = _fallback_sigmoid(days_to_due, workload_g, on_time_rate)
        risk_score = 0.60 * ml_prob + 0.40 * heuristic_prob
    else:
        risk_score = _fallback_sigmoid(days_to_due, workload_g, on_time_rate)

    if order.status == "DELIVERED":
        risk_score = 0.05 if _is_order_on_time(order) else 0.75
    elif order.status == "LATE" or days_to_due < 0:
        risk_score = max(risk_score, 0.85)

    risk_score = round(min(0.99, max(0.01, risk_score)), 2)
    if risk_score >= 0.70:
        level = "HIGH"
    elif risk_score >= 0.35:
        level = "MEDIUM"
    else:
        level = "LOW"

    reasons: list[str] = []
    if order.status == "DELIVERED":
        reasons.append("Order has already been delivered.")
    elif days_to_due < 0:
        reasons.append(f"Order is {abs(days_to_due)} day(s) past its due date.")
    elif days_to_due <= 3:
        reasons.append(f"Tight turnaround: only {days_to_due} day(s) remaining until due date.")
    else:
        reasons.append(f"{days_to_due} day(s) remaining until due date.")

    reasons.append(
        f"Karigar holds {workload_g:.1f}g of open/late gold workload across {len(open_orders)} order(s)."
    )
    if total_closed > 0:
        reasons.append(
            f"Karigar historical on-time rate is {on_time_rate * 100:.0f}% "
            f"({on_time_count}/{total_closed} completed/late orders)."
        )
    else:
        reasons.append("No prior completed orders recorded for this karigar yet.")

    return DeliveryRiskOut(
        order_id=order_id,
        risk_score=risk_score,
        level=level,  # type: ignore[arg-type]
        days_to_due=days_to_due,
        reasons=reasons,
    )
