import type {
  ApiErrorBody,
  ApproveSettlementRequest,
  ConfirmLedgerEntryRequest,
  ConsentRequest,
  CreateLedgerEntryRequest,
  CreateOrderRequest,
  DeliveryRiskResponse,
  DemoSeedResponse,
  DisputeLedgerEntryRequest,
  DisputeReconcileRequest,
  DisputeReconcileResponse,
  Karigar,
  LedgerEntry,
  LedgerVerifyResponse,
  Order,
  TrustRecordResponse,
  VoiceParseRequest,
  VoiceParseResponse,
  WastageAgentResponse,
} from '../types/contract';
import { mockApi } from './mockDb';

const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:8000/api').replace(/\/$/, '');
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export class ApiError extends Error {
  status: number;
  detail?: string;

  constructor(message: string, status: number, detail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export function isMockMode(): boolean {
  return USE_MOCK;
}

export function getApiBase(): string {
  return API_BASE;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      body = null;
    }
    throw new ApiError(
      body?.error || `Request failed (${response.status})`,
      response.status,
      body?.detail,
    );
  }

  return (await response.json()) as T;
}

export const api = {
  getKarigars(): Promise<Karigar[]> {
    if (USE_MOCK) return mockApi.getKarigars();
    return request<Karigar[]>('/karigars');
  },

  getOrders(karigarId?: string): Promise<Order[]> {
    if (USE_MOCK) return mockApi.getOrders(karigarId);
    const query = karigarId ? `?karigar_id=${encodeURIComponent(karigarId)}` : '';
    return request<Order[]>(`/orders${query}`);
  },

  createOrder(payload: CreateOrderRequest): Promise<Order> {
    if (USE_MOCK) return mockApi.createOrder(payload);
    return request<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getLedger(params?: { karigar_id?: string; order_id?: string }): Promise<LedgerEntry[]> {
    if (USE_MOCK) return mockApi.getLedger(params);
    const search = new URLSearchParams();
    if (params?.karigar_id) search.set('karigar_id', params.karigar_id);
    if (params?.order_id) search.set('order_id', params.order_id);
    const qs = search.toString();
    return request<LedgerEntry[]>(`/ledger${qs ? `?${qs}` : ''}`);
  },

  createLedgerEntry(payload: CreateLedgerEntryRequest): Promise<LedgerEntry> {
    if (USE_MOCK) return mockApi.createLedgerEntry(payload);
    return request<LedgerEntry>('/ledger/entries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  confirmLedgerEntry(id: string, payload: ConfirmLedgerEntryRequest): Promise<LedgerEntry> {
    if (USE_MOCK) return mockApi.confirmLedgerEntry(id, payload);
    return request<LedgerEntry>(`/ledger/entries/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  disputeLedgerEntry(id: string, payload: DisputeLedgerEntryRequest): Promise<LedgerEntry> {
    if (USE_MOCK) return mockApi.disputeLedgerEntry(id, payload);
    return request<LedgerEntry>(`/ledger/entries/${encodeURIComponent(id)}/dispute`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verifyLedger(): Promise<LedgerVerifyResponse> {
    if (USE_MOCK) return mockApi.verifyLedger();
    return request<LedgerVerifyResponse>('/ledger/verify');
  },

  parseVoice(payload: VoiceParseRequest): Promise<VoiceParseResponse> {
    if (USE_MOCK) return mockApi.parseVoice(payload);
    return request<VoiceParseResponse>('/voice/parse', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getWastageAgent(karigarId: string): Promise<WastageAgentResponse> {
    if (USE_MOCK) return mockApi.getWastageAgent(karigarId);
    return request<WastageAgentResponse>(
      `/agents/wastage?karigar_id=${encodeURIComponent(karigarId)}`,
    );
  },

  getDeliveryRisk(orderId: string): Promise<DeliveryRiskResponse> {
    if (USE_MOCK) return mockApi.getDeliveryRisk(orderId);
    return request<DeliveryRiskResponse>(
      `/agents/delivery-risk?order_id=${encodeURIComponent(orderId)}`,
    );
  },

  reconcileDispute(payload: DisputeReconcileRequest): Promise<DisputeReconcileResponse> {
    if (USE_MOCK) return mockApi.reconcileDispute(payload);
    return request<DisputeReconcileResponse>('/agents/dispute/reconcile', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  approveSettlement(
    settlementId: string,
    payload: ApproveSettlementRequest,
  ): Promise<DisputeReconcileResponse> {
    if (USE_MOCK) return mockApi.approveSettlement(settlementId, payload);
    return request<DisputeReconcileResponse>(
      `/settlements/${encodeURIComponent(settlementId)}/approve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  getTrustRecord(karigarId: string, shared = false): Promise<TrustRecordResponse> {
    if (USE_MOCK) return mockApi.getTrustRecord(karigarId, shared);
    const suffix = shared ? '?shared=true' : '';
    return request<TrustRecordResponse>(
      `/karigars/${encodeURIComponent(karigarId)}/trust-record${suffix}`,
    );
  },

  updateConsent(karigarId: string, payload: ConsentRequest): Promise<TrustRecordResponse> {
    if (USE_MOCK) return mockApi.updateConsent(karigarId, payload);
    return request<TrustRecordResponse>(`/karigars/${encodeURIComponent(karigarId)}/consent`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  seedDemo(): Promise<DemoSeedResponse> {
    if (USE_MOCK) return mockApi.seedDemo();
    return request<DemoSeedResponse>('/demo/seed', {
      method: 'POST',
    });
  },
};
