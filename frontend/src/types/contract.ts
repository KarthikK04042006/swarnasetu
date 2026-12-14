export type LanguageCode = 'kn' | 'hi' | 'en';

export type OrderStatus = 'OPEN' | 'DELIVERED' | 'LATE';

export type LedgerEntryType = 'ISSUE' | 'RETURN' | 'SCRAP' | 'PAYMENT';

export type PartyRole = 'jeweller' | 'karigar';

export type LedgerEntryStatus = 'PENDING' | 'CONFIRMED' | 'DISPUTED';

export type DeliveryRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type SettlementStatus = 'PROPOSED' | 'SETTLED';

export interface Jeweller {
  id: string;
  name: string;
}

export interface Karigar {
  id: string;
  name: string;
  language: LanguageCode;
  phone_masked: string;
}

export interface Order {
  id: string;
  jeweller_id: string;
  karigar_id: string;
  customer_label: string;
  item: string;
  due_date: string;
  status: OrderStatus;
  issued_weight_mg: number;
}

export interface LedgerEntry {
  id: string;
  order_id: string;
  karigar_id: string;
  jeweller_id: string;
  type: LedgerEntryType;
  gold_weight_mg: number;
  amount_inr: number | null;
  purity: string;
  note: string;
  created_by: PartyRole;
  status: LedgerEntryStatus;
  confirmed_by_jeweller: boolean;
  confirmed_by_karigar: boolean;
  prev_hash: string;
  hash: string;
  created_at: string;
  is_simulated: boolean;
}

export interface CreateOrderRequest {
  karigar_id: string;
  customer_label: string;
  item: string;
  due_date: string;
  issued_weight_mg: number;
}

export interface CreateLedgerEntryRequest {
  order_id: string;
  karigar_id: string;
  type: LedgerEntryType;
  gold_weight_mg: number;
  amount_inr?: number | null;
  purity: string;
  note: string;
  created_by: PartyRole;
}

export interface ConfirmLedgerEntryRequest {
  party: PartyRole;
}

export interface DisputeLedgerEntryRequest {
  party: PartyRole;
  reason: string;
  claimed_weight_mg: number;
}

export interface LedgerVerifyResponse {
  valid: boolean;
  broken_at_entry_id: string | null;
}

export interface VoiceParseRequest {
  transcript: string;
  language: LanguageCode;
  karigar_id: string;
}

export interface VoiceParseDraft {
  order_id: string | null;
  type: LedgerEntryType;
  gold_weight_mg: number;
  purity: string | null;
  note: string;
}

export interface VoiceParseResponse {
  draft: VoiceParseDraft;
  readback_text: string;
  confidence: number;
  needs_clarification: boolean;
  clarification_question: string | null;
}

export interface WastageAgentResponse {
  karigar_id: string;
  baseline_pct: number;
  current_pct: number;
  z_score: number;
  flagged: boolean;
  rule_baseline_flagged: boolean;
  method: string;
  explanation: string;
  confidence: number;
}

export interface DeliveryRiskResponse {
  order_id: string;
  risk_score: number;
  level: DeliveryRiskLevel;
  days_to_due: number;
  reasons: string[];
}

export interface DisputeReconcileRequest {
  order_id: string;
}

export interface DisputeDiff {
  entry_id: string;
  field: string;
  jeweller_value: string | number;
  karigar_value: string | number;
}

export interface DisputeReconcileResponse {
  settlement_id: string;
  order_id: string;
  jeweller_total_mg: number;
  karigar_total_mg: number;
  diffs: DisputeDiff[];
  proposed_adjustment_mg: number;
  rationale: string;
  approvals: {
    jeweller: boolean;
    karigar: boolean;
  };
  status: SettlementStatus;
}

export interface ApproveSettlementRequest {
  party: PartyRole;
}

export interface TrustRecordResponse {
  karigar_id: string;
  orders_delivered: number;
  on_time_rate: number;
  dispute_rate: number;
  avg_wastage_pct: number;
  share_consent: boolean;
}

export interface ConsentRequest {
  share: boolean;
}

export interface DemoSeedResponse {
  ok: boolean;
}

export interface ApiErrorBody {
  error: string;
  detail?: string;
}
