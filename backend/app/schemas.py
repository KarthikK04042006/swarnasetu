"""Pydantic v2 schemas matching the SwarnaSetu shared API contract."""

from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


Language = Literal["kn", "hi", "en"]
OrderStatus = Literal["OPEN", "DELIVERED", "LATE"]
LedgerEntryType = Literal["ISSUE", "RETURN", "SCRAP", "PAYMENT"]
Party = Literal["jeweller", "karigar"]
LedgerStatus = Literal["PENDING", "CONFIRMED", "DISPUTED"]
RiskLevel = Literal["LOW", "MEDIUM", "HIGH"]
SettlementStatus = Literal["PROPOSED", "SETTLED"]


class JewellerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str


class KarigarOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    language: Language
    phone_masked: str


class OrderCreate(BaseModel):
    karigar_id: str
    customer_label: str = Field(min_length=1, max_length=200)
    item: str = Field(min_length=1, max_length=120)
    due_date: str = Field(min_length=4, max_length=32)
    issued_weight_mg: int = Field(gt=0)


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    jeweller_id: str
    karigar_id: str
    customer_label: str
    item: str
    due_date: str
    status: OrderStatus
    issued_weight_mg: int


class LedgerEntryCreate(BaseModel):
    order_id: str
    karigar_id: str
    type: LedgerEntryType
    gold_weight_mg: int = Field(ge=0)
    amount_inr: Optional[int] = Field(default=None, ge=0)
    purity: str = Field(min_length=1, max_length=16)
    note: str = Field(default="", max_length=500)
    created_by: Party

    @model_validator(mode="after")
    def validate_payment_fields(self) -> "LedgerEntryCreate":
        if self.type != "PAYMENT":
            self.amount_inr = None
            if self.gold_weight_mg <= 0:
                raise ValueError("gold_weight_mg must be > 0 for non-PAYMENT entries")
        elif self.amount_inr is None:
            raise ValueError("amount_inr is required for PAYMENT entries")
        return self


class LedgerEntryOut(BaseModel):
    id: str
    order_id: str
    karigar_id: str
    jeweller_id: str
    type: LedgerEntryType
    gold_weight_mg: int
    amount_inr: Optional[int]
    purity: str
    note: str
    created_by: Party
    status: LedgerStatus
    confirmed_by_jeweller: bool
    confirmed_by_karigar: bool
    prev_hash: str
    hash: str
    created_at: str
    is_simulated: bool


class ConfirmRequest(BaseModel):
    party: Party


class DisputeRequest(BaseModel):
    party: Party
    reason: str = Field(min_length=1, max_length=500)
    claimed_weight_mg: int = Field(ge=0)


class VerifyResponse(BaseModel):
    valid: bool
    broken_at_entry_id: Optional[str]


class VoiceParseRequest(BaseModel):
    transcript: str = Field(min_length=1)
    language: Language
    karigar_id: str


class VoiceDraft(BaseModel):
    order_id: Optional[str]
    type: LedgerEntryType
    gold_weight_mg: int = Field(ge=0)
    purity: Optional[str]
    note: str


class VoiceParseResponse(BaseModel):
    draft: VoiceDraft
    readback_text: str
    confidence: float = Field(ge=0.0, le=1.0)
    needs_clarification: bool
    clarification_question: Optional[str]


class WastageAnalysisOut(BaseModel):
    karigar_id: str
    baseline_pct: float
    current_pct: float
    z_score: float
    flagged: bool
    rule_baseline_flagged: bool
    method: str
    explanation: str
    confidence: float = Field(ge=0.0, le=1.0)


class DeliveryRiskOut(BaseModel):
    order_id: str
    risk_score: float = Field(ge=0.0, le=1.0)
    level: RiskLevel
    days_to_due: int
    reasons: list[str]


class ReconcileRequest(BaseModel):
    order_id: str


class DisputeDiff(BaseModel):
    entry_id: str
    field: str
    jeweller_value: Any
    karigar_value: Any


class ApprovalsOut(BaseModel):
    jeweller: bool
    karigar: bool


class SettlementOut(BaseModel):
    settlement_id: str
    order_id: str
    jeweller_total_mg: int
    karigar_total_mg: int
    diffs: list[DisputeDiff]
    proposed_adjustment_mg: int
    rationale: str
    approvals: ApprovalsOut
    status: SettlementStatus


class ApproveRequest(BaseModel):
    party: Party


class TrustRecordOut(BaseModel):
    karigar_id: str
    orders_delivered: int
    on_time_rate: float
    dispute_rate: float
    avg_wastage_pct: float
    share_consent: bool


class ConsentRequest(BaseModel):
    share: bool


class SeedResponse(BaseModel):
    ok: bool


class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None

