import type {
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
  Jeweller,
  Karigar,
  LanguageCode,
  LedgerEntry,
  LedgerEntryType,
  LedgerVerifyResponse,
  Order,
  TrustRecordResponse,
  VoiceParseRequest,
  VoiceParseResponse,
  WastageAgentResponse,
} from '../types/contract';

const GENESIS_HASH = '0000000000000000000000000000000000000000';

function computeEntryHash(
  prevHash: string,
  entry: Pick<
    LedgerEntry,
    'id' | 'order_id' | 'karigar_id' | 'type' | 'gold_weight_mg' | 'purity' | 'created_at'
  >,
): string {
  const payload = `${prevHash}|${entry.id}|${entry.order_id}|${entry.karigar_id}|${entry.type}|${entry.gold_weight_mg}|${entry.purity}|${entry.created_at}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i += 1) {
    const c = payload.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const p3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
  const p4 = ((h1 + h2) >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}${p3}${p4}`;
}

interface MockDisputeClaim {
  entry_id: string;
  claimed_weight_mg: number;
  reason: string;
}

interface MockState {
  jeweller: Jeweller;
  karigars: Karigar[];
  orders: Order[];
  ledger: LedgerEntry[];
  disputeClaims: Record<string, MockDisputeClaim>;
  settlements: Record<string, DisputeReconcileResponse>;
  consents: Record<string, boolean>;
  trustBase: Record<string, Omit<TrustRecordResponse, 'share_consent'>>;
}

function buildInitialState(): MockState {
  const jeweller: Jeweller = {
    id: 'jew_ave_01',
    name: 'Sri Lakshmi Jewellers, Avenue Road',
  };

  const karigars: Karigar[] = [
    {
      id: 'kar_ramesh',
      name: 'Ramesh Acharya',
      language: 'kn',
      phone_masked: '+91 ••••• 4821',
    },
    {
      id: 'kar_salim',
      name: 'Salim Khan',
      language: 'hi',
      phone_masked: '+91 ••••• 9104',
    },
    {
      id: 'kar_lakshmi',
      name: 'Lakshmi Narayanan',
      language: 'en',
      phone_masked: '+91 ••••• 6372',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord_sharma',
      jeweller_id: jeweller.id,
      karigar_id: 'kar_ramesh',
      customer_label: 'Sharma Wedding',
      item: '22K Temple Haram Necklace',
      due_date: '2026-12-16T18:00:00+05:30',
      status: 'OPEN',
      issued_weight_mg: 48000,
    },
    {
      id: 'ord_desai',
      jeweller_id: jeweller.id,
      karigar_id: 'kar_ramesh',
      customer_label: 'Desai Engagement',
      item: '22K Bridal Kada Pair',
      due_date: '2026-12-19T18:00:00+05:30',
      status: 'OPEN',
      issued_weight_mg: 35000,
    },
    {
      id: 'ord_iyer',
      jeweller_id: jeweller.id,
      karigar_id: 'kar_salim',
      customer_label: 'Iyer Muhurtham',
      item: '22K Polki Jhumkas',
      due_date: '2026-12-18T18:00:00+05:30',
      status: 'OPEN',
      issued_weight_mg: 22000,
    },
    {
      id: 'ord_patel',
      jeweller_id: jeweller.id,
      karigar_id: 'kar_salim',
      customer_label: 'Patel Custom',
      item: '22K Rope Chain (18 in)',
      due_date: '2026-12-23T18:00:00+05:30',
      status: 'OPEN',
      issued_weight_mg: 18000,
    },
    {
      id: 'ord_mehta',
      jeweller_id: jeweller.id,
      karigar_id: 'kar_lakshmi',
      customer_label: 'Mehta Family',
      item: '22K Mangalsutra Pendant',
      due_date: '2026-12-10T18:00:00+05:30',
      status: 'DELIVERED',
      issued_weight_mg: 16500,
    },
  ];

  const rawEntries: Omit<LedgerEntry, 'prev_hash' | 'hash' | 'is_simulated'>[] = [
    {
      id: 'ent_001',
      order_id: 'ord_mehta',
      karigar_id: 'kar_lakshmi',
      jeweller_id: jeweller.id,
      type: 'ISSUE',
      gold_weight_mg: 16500,
      amount_inr: null,
      purity: '22K',
      note: 'Issued 22K gold bar for Mehta Mangalsutra',
      created_by: 'jeweller',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-03T10:15:00+05:30',
    },
    {
      id: 'ent_002',
      order_id: 'ord_mehta',
      karigar_id: 'kar_lakshmi',
      jeweller_id: jeweller.id,
      type: 'RETURN',
      gold_weight_mg: 15820,
      amount_inr: null,
      purity: '22K',
      note: 'Finished Mangalsutra pendant returned',
      created_by: 'karigar',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-09T16:40:00+05:30',
    },
    {
      id: 'ent_003',
      order_id: 'ord_mehta',
      karigar_id: 'kar_lakshmi',
      jeweller_id: jeweller.id,
      type: 'SCRAP',
      gold_weight_mg: 320,
      amount_inr: null,
      purity: '22K',
      note: 'Filing dust returned (2.18% net wastage)',
      created_by: 'jeweller',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-09T17:05:00+05:30',
    },
    {
      id: 'ent_004',
      order_id: 'ord_mehta',
      karigar_id: 'kar_lakshmi',
      jeweller_id: jeweller.id,
      type: 'PAYMENT',
      gold_weight_mg: 0,
      amount_inr: 6400,
      purity: '22K',
      note: 'Making charges settled via UPI',
      created_by: 'jeweller',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-10T11:20:00+05:30',
    },
    {
      id: 'ent_005',
      order_id: 'ord_sharma',
      karigar_id: 'kar_ramesh',
      jeweller_id: jeweller.id,
      type: 'ISSUE',
      gold_weight_mg: 48000,
      amount_inr: null,
      purity: '22K',
      note: '22K casting gold issued for Sharma Temple Haram',
      created_by: 'jeweller',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-10T09:45:00+05:30',
    },
    {
      id: 'ent_006',
      order_id: 'ord_sharma',
      karigar_id: 'kar_ramesh',
      jeweller_id: jeweller.id,
      type: 'RETURN',
      gold_weight_mg: 25100,
      amount_inr: null,
      purity: '22K',
      note: 'Partial necklace frame + pendant body weighed (4.4% wastage est.)',
      created_by: 'karigar',
      status: 'PENDING',
      confirmed_by_jeweller: false,
      confirmed_by_karigar: true,
      created_at: '2026-12-13T18:10:00+05:30',
    },
    {
      id: 'ent_007',
      order_id: 'ord_desai',
      karigar_id: 'kar_ramesh',
      jeweller_id: jeweller.id,
      type: 'ISSUE',
      gold_weight_mg: 35000,
      amount_inr: null,
      purity: '22K',
      note: 'Issued 35.000 g gold rod for Desai Bridal Kadas',
      created_by: 'jeweller',
      status: 'PENDING',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: false,
      created_at: '2026-12-14T10:05:00+05:30',
    },
    {
      id: 'ent_008',
      order_id: 'ord_iyer',
      karigar_id: 'kar_salim',
      jeweller_id: jeweller.id,
      type: 'ISSUE',
      gold_weight_mg: 22000,
      amount_inr: null,
      purity: '22K',
      note: '22K gold sheet issued for Iyer Polki Jhumkas',
      created_by: 'jeweller',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-11T11:00:00+05:30',
    },
    {
      id: 'ent_009',
      order_id: 'ord_iyer',
      karigar_id: 'kar_salim',
      jeweller_id: jeweller.id,
      type: 'RETURN',
      gold_weight_mg: 20450,
      amount_inr: null,
      purity: '22K',
      note: 'Jeweller scale recorded 20.450 g net gold after polki deduction',
      created_by: 'jeweller',
      status: 'DISPUTED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: false,
      created_at: '2026-12-13T15:30:00+05:30',
    },
    {
      id: 'ent_010',
      order_id: 'ord_patel',
      karigar_id: 'kar_salim',
      jeweller_id: jeweller.id,
      type: 'ISSUE',
      gold_weight_mg: 18000,
      amount_inr: null,
      purity: '22K',
      note: '22K wire issued for Patel Rope Chain',
      created_by: 'jeweller',
      status: 'CONFIRMED',
      confirmed_by_jeweller: true,
      confirmed_by_karigar: true,
      created_at: '2026-12-14T12:20:00+05:30',
    },
  ];

  let prevHash = GENESIS_HASH;
  const ledger: LedgerEntry[] = rawEntries.map((item) => {
    const hash = computeEntryHash(prevHash, item);
    const full: LedgerEntry = {
      ...item,
      prev_hash: prevHash,
      hash,
      is_simulated: true,
    };
    prevHash = hash;
    return full;
  });

  return {
    jeweller,
    karigars,
    orders,
    ledger,
    disputeClaims: {
      ent_009: {
        entry_id: 'ent_009',
        claimed_weight_mg: 21180,
        reason: 'Polki kundan wax & 22K kadi weight counted at 21.180 g on workshop scale.',
      },
    },
    settlements: {},
    consents: {
      kar_ramesh: true,
      kar_salim: false,
      kar_lakshmi: true,
    },
    trustBase: {
      kar_ramesh: {
        karigar_id: 'kar_ramesh',
        orders_delivered: 42,
        on_time_rate: 0.88,
        dispute_rate: 0.02,
        avg_wastage_pct: 2.3,
      },
      kar_salim: {
        karigar_id: 'kar_salim',
        orders_delivered: 31,
        on_time_rate: 0.94,
        dispute_rate: 0.06,
        avg_wastage_pct: 1.9,
      },
      kar_lakshmi: {
        karigar_id: 'kar_lakshmi',
        orders_delivered: 58,
        on_time_rate: 0.97,
        dispute_rate: 0.0,
        avg_wastage_pct: 2.2,
      },
    },
  };
}

let state: MockState = buildInitialState();

function delay(ms = 140): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeScriptDigits(input: string): string {
  const kannadaZero = '೦'.charCodeAt(0);
  const devanagariZero = '०'.charCodeAt(0);
  return input.replace(/[೦-೯०-९]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= kannadaZero && code <= kannadaZero + 9) {
      return String(code - kannadaZero);
    }
    if (code >= devanagariZero && code <= devanagariZero + 9) {
      return String(code - devanagariZero);
    }
    return ch;
  });
}

function detectEntryType(text: string): LedgerEntryType {
  const lower = text.toLowerCase();
  if (
    lower.includes('scrap') ||
    lower.includes('dust') ||
    lower.includes('chura') ||
    lower.includes('hodi') ||
    lower.includes('puddi') ||
    text.includes('चूरा') ||
    text.includes('ಪುಡಿ') ||
    text.includes('ಹೊಡಿ')
  ) {
    return 'SCRAP';
  }
  if (
    lower.includes('payment') ||
    lower.includes('paid') ||
    lower.includes('majduri') ||
    lower.includes('paisa') ||
    lower.includes('rupees') ||
    text.includes('भुगतान') ||
    text.includes('मजदूरी') ||
    text.includes('ಹಣ') ||
    text.includes('ಕೂಲಿ')
  ) {
    return 'PAYMENT';
  }
  if (
    lower.includes('return') ||
    lower.includes('returned') ||
    lower.includes('finished') ||
    lower.includes('ready') ||
    lower.includes('wapas') ||
    lower.includes('kottide') ||
    text.includes('वापस') ||
    text.includes('तैयार') ||
    text.includes('ಕೊಟ್ಟಿದ್ದೇನೆ') ||
    text.includes('ವಾಪಸ್') ||
    text.includes('ಸಿದ್ಧ')
  ) {
    return 'RETURN';
  }
  return 'ISSUE';
}

function buildReadbackText(
  lang: LanguageCode,
  type: LedgerEntryType,
  weightMg: number,
  orderLabel: string,
): string {
  const grams = (weightMg / 1000).toFixed(3);
  if (lang === 'kn') {
    const verb =
      type === 'ISSUE'
        ? 'ಚಿನ್ನ ಸ್ವೀಕರಿಸಲಾಗಿದೆ'
        : type === 'RETURN'
          ? 'ತಯಾರಾದ ಆಭರಣ ವಾಪಸ್'
          : type === 'SCRAP'
            ? 'ಚಿನ್ನದ ಪುಡಿ ದಾಖಲು'
            : 'ಮಜೂರಿ ಪಾವತಿ';
    return `ದೃಢೀಕರಿಸಿ: ${grams} ಗ್ರಾಂ ${verb} — ${orderLabel}. ಸರಿ ಇದೆಯೇ?`;
  }
  if (lang === 'hi') {
    const verb =
      type === 'ISSUE'
        ? 'सोना प्राप्त हुआ'
        : type === 'RETURN'
          ? 'तैयार गहना वापस'
          : type === 'SCRAP'
            ? 'चूरा/स्क्रैप दर्ज'
            : 'मजदूरी भुगतान';
    return `पुष्टि करें: ${grams} ग्राम ${verb} — ${orderLabel}। क्या यह सही है?`;
  }
  const verb =
    type === 'ISSUE'
      ? 'gold received'
      : type === 'RETURN'
        ? 'finished piece returned'
        : type === 'SCRAP'
          ? 'scrap gold logged'
          : 'making payment logged';
  return `Confirm: ${grams} g ${verb} for ${orderLabel}. Is this correct?`;
}

export const mockApi = {
  async getKarigars(): Promise<Karigar[]> {
    await delay(100);
    return structuredClone(state.karigars);
  },

  async getOrders(karigarId?: string): Promise<Order[]> {
    await delay(120);
    const list = karigarId
      ? state.orders.filter((o) => o.karigar_id === karigarId)
      : state.orders;
    return structuredClone(list);
  },

  async createOrder(payload: CreateOrderRequest): Promise<Order> {
    await delay(160);
    const id = `ord_${Date.now().toString(36)}`;
    const order: Order = {
      id,
      jeweller_id: state.jeweller.id,
      karigar_id: payload.karigar_id,
      customer_label: payload.customer_label,
      item: payload.item,
      due_date: payload.due_date,
      status: 'OPEN',
      issued_weight_mg: payload.issued_weight_mg,
    };
    state.orders.unshift(order);

    const prevHash = state.ledger.at(-1)?.hash ?? GENESIS_HASH;
    const entryBase = {
      id: `ent_${String(state.ledger.length + 1).padStart(3, '0')}`,
      order_id: order.id,
      karigar_id: order.karigar_id,
      jeweller_id: state.jeweller.id,
      type: 'ISSUE' as const,
      gold_weight_mg: payload.issued_weight_mg,
      amount_inr: null,
      purity: '22K',
      note: `Initial issue for ${payload.customer_label} (${payload.item})`,
      created_by: 'jeweller' as const,
      status: 'PENDING' as const,
      confirmed_by_jeweller: true,
      confirmed_by_karigar: false,
      created_at: new Date().toISOString(),
    };
    state.ledger.push({
      ...entryBase,
      prev_hash: prevHash,
      hash: computeEntryHash(prevHash, entryBase),
      is_simulated: true,
    });

    return structuredClone(order);
  },

  async getLedger(params?: { karigar_id?: string; order_id?: string }): Promise<LedgerEntry[]> {
    await delay(120);
    let list = state.ledger;
    if (params?.karigar_id) {
      list = list.filter((e) => e.karigar_id === params.karigar_id);
    }
    if (params?.order_id) {
      list = list.filter((e) => e.order_id === params.order_id);
    }
    return structuredClone(list);
  },

  async createLedgerEntry(payload: CreateLedgerEntryRequest): Promise<LedgerEntry> {
    await delay(160);
    const prevHash = state.ledger.at(-1)?.hash ?? GENESIS_HASH;
    const base = {
      id: `ent_${String(state.ledger.length + 1).padStart(3, '0')}`,
      order_id: payload.order_id,
      karigar_id: payload.karigar_id,
      jeweller_id: state.jeweller.id,
      type: payload.type,
      gold_weight_mg: payload.gold_weight_mg,
      amount_inr: payload.type === 'PAYMENT' ? (payload.amount_inr ?? 0) : null,
      purity: payload.purity || '22K',
      note: payload.note,
      created_by: payload.created_by,
      status: 'PENDING' as const,
      confirmed_by_jeweller: payload.created_by === 'jeweller',
      confirmed_by_karigar: payload.created_by === 'karigar',
      created_at: new Date().toISOString(),
    };
    const created: LedgerEntry = {
      ...base,
      prev_hash: prevHash,
      hash: computeEntryHash(prevHash, base),
      is_simulated: true,
    };
    state.ledger.push(created);
    return structuredClone(created);
  },

  async confirmLedgerEntry(id: string, payload: ConfirmLedgerEntryRequest): Promise<LedgerEntry> {
    await delay(130);
    const entry = state.ledger.find((e) => e.id === id);
    if (!entry) {
      throw new Error(`Ledger entry ${id} not found`);
    }
    if (payload.party === 'jeweller') {
      entry.confirmed_by_jeweller = true;
    } else {
      entry.confirmed_by_karigar = true;
    }
    if (entry.confirmed_by_jeweller && entry.confirmed_by_karigar) {
      entry.status = 'CONFIRMED';
    }
    return structuredClone(entry);
  },

  async disputeLedgerEntry(id: string, payload: DisputeLedgerEntryRequest): Promise<LedgerEntry> {
    await delay(150);
    const entry = state.ledger.find((e) => e.id === id);
    if (!entry) {
      throw new Error(`Ledger entry ${id} not found`);
    }
    entry.status = 'DISPUTED';
    if (payload.party === 'karigar') {
      entry.confirmed_by_karigar = false;
    } else {
      entry.confirmed_by_jeweller = false;
    }
    state.disputeClaims[id] = {
      entry_id: id,
      claimed_weight_mg: payload.claimed_weight_mg,
      reason: payload.reason,
    };
    return structuredClone(entry);
  },

  async verifyLedger(): Promise<LedgerVerifyResponse> {
    await delay(180);
    let expectedPrev = GENESIS_HASH;
    for (const entry of state.ledger) {
      if (entry.prev_hash !== expectedPrev) {
        return { valid: false, broken_at_entry_id: entry.id };
      }
      const recomputed = computeEntryHash(expectedPrev, entry);
      if (entry.hash !== recomputed) {
        return { valid: false, broken_at_entry_id: entry.id };
      }
      expectedPrev = entry.hash;
    }
    return { valid: true, broken_at_entry_id: null };
  },

  async parseVoice(payload: VoiceParseRequest): Promise<VoiceParseResponse> {
    await delay(220);
    const normalized = normalizeScriptDigits(payload.transcript);
    const weightMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gms|gram|grams|ಗ್ರಾಂ|ग्राम)?/i);
    const grams = weightMatch ? Number.parseFloat(weightMatch[1]) : 0;
    const weightMg = Number.isFinite(grams) && grams > 0 ? Math.round(grams * 1000) : 0;

    const purityMatch = normalized.match(/(24k|22k|18k|916)/i);
    const purity = purityMatch ? purityMatch[1].toUpperCase() : '22K';

    const type = detectEntryType(normalized);
    const karigarOrders = state.orders.filter((o) => o.karigar_id === payload.karigar_id);

    const lower = normalized.toLowerCase();
    const matchedOrder =
      karigarOrders.find((o) => {
        const custToken = o.customer_label.toLowerCase().split(' ')[0];
        const itemWords = o.item.toLowerCase().split(/\s+/);
        return (
          lower.includes(custToken) ||
          itemWords.some((w) => w.length > 3 && lower.includes(w)) ||
          (o.id === 'ord_sharma' &&
            (normalized.includes('ಶರ್ಮಾ') || normalized.includes('शर्मा') || lower.includes('necklace'))) ||
          (o.id === 'ord_desai' &&
            (normalized.includes('ದೇಸಾಯಿ') || normalized.includes('देसाई') || lower.includes('kada'))) ||
          (o.id === 'ord_iyer' &&
            (normalized.includes('ಅಯ್ಯರ್') || normalized.includes('अय्यर') || lower.includes('jhumka'))) ||
          (o.id === 'ord_patel' &&
            (normalized.includes('ಪಟೇಲ್') || normalized.includes('पटेल') || lower.includes('chain')))
        );
      }) ?? karigarOrders[0] ?? null;

    if (weightMg <= 0) {
      const clarificationQuestion =
        payload.language === 'kn'
          ? 'ದಯವಿಟ್ಟು ಚಿನ್ನದ ತೂಕವನ್ನು ಗ್ರಾಮ್‌ಗಳಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ (ಉದಾ: 25 ಗ್ರಾಂ).'
          : payload.language === 'hi'
            ? 'कृपया सोने का वजन ग्राम में स्पष्ट बोलें (जैसे: 25 ग्राम)।'
            : 'Please state the gold weight in grams (for example, "25 grams").';
      return {
        draft: {
          order_id: matchedOrder?.id ?? null,
          type,
          gold_weight_mg: 0,
          purity,
          note: payload.transcript.trim(),
        },
        readback_text: clarificationQuestion,
        confidence: 0.48,
        needs_clarification: true,
        clarification_question: clarificationQuestion,
      };
    }

    const orderLabel = matchedOrder
      ? `${matchedOrder.customer_label} — ${matchedOrder.item}`
      : 'Unassigned order';

    return {
      draft: {
        order_id: matchedOrder?.id ?? null,
        type,
        gold_weight_mg: weightMg,
        purity,
        note: payload.transcript.trim(),
      },
      readback_text: buildReadbackText(payload.language, type, weightMg, orderLabel),
      confidence: matchedOrder ? 0.94 : 0.72,
      needs_clarification: matchedOrder == null,
      clarification_question:
        matchedOrder == null ? 'Which order is this entry for?' : null,
    };
  },

  async getWastageAgent(karigarId: string): Promise<WastageAgentResponse> {
    await delay(120);
    if (karigarId === 'kar_ramesh') {
      return {
        karigar_id: karigarId,
        baseline_pct: 2.1,
        current_pct: 4.4,
        z_score: 2.68,
        flagged: true,
        rule_baseline_flagged: false,
        method: 'Per-karigar, per-item z-score (2.0σ threshold) vs 5.0% flat rule baseline',
        explanation:
          'Recent 22K temple-work wastage (4.4%) sits 2.68σ above Ramesh’s 12-order baseline (2.1%). The flat 5.0% rule baseline did not trigger. Worth reviewing solder allowance or filing-dust recovery together.',
        confidence: 0.87,
      };
    }
    if (karigarId === 'kar_salim') {
      return {
        karigar_id: karigarId,
        baseline_pct: 1.9,
        current_pct: 2.0,
        z_score: 0.31,
        flagged: false,
        rule_baseline_flagged: false,
        method: 'Per-karigar, per-item z-score (2.0σ threshold) vs 5.0% flat rule baseline',
        explanation:
          'Current wastage (2.0%) tracks closely with Salim’s polki & chain baseline (1.9%). No statistical shift observed.',
        confidence: 0.91,
      };
    }
    return {
      karigar_id: karigarId,
      baseline_pct: 2.3,
      current_pct: 2.1,
      z_score: -0.42,
      flagged: false,
      rule_baseline_flagged: false,
      method: 'Per-karigar, per-item z-score (2.0σ threshold) vs 5.0% flat rule baseline',
      explanation:
        'Current wastage (2.1%) is slightly lower than Lakshmi’s historical baseline (2.3%) after full scrap recovery.',
      confidence: 0.94,
    };
  },

  async getDeliveryRisk(orderId: string): Promise<DeliveryRiskResponse> {
    await delay(110);
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }
    if (order.id === 'ord_sharma') {
      return {
        order_id: orderId,
        risk_score: 0.86,
        level: 'HIGH',
        days_to_due: 2,
        reasons: [
          'Wedding deadline is 2 days away with only partial frame logged',
          'Karigar holds 2 concurrent open bridal orders (83.000 g total)',
          'Historical turnaround for 45g+ temple haram averages 6.5 days',
        ],
      };
    }
    if (order.id === 'ord_desai') {
      return {
        order_id: orderId,
        risk_score: 0.56,
        level: 'MEDIUM',
        days_to_due: 5,
        reasons: [
          'Initial 35.000 g issue entry is still pending karigar confirmation',
          'Karigar also prioritized Sharma Wedding haram due Dec 16',
        ],
      };
    }
    if (order.id === 'ord_iyer') {
      return {
        order_id: orderId,
        risk_score: 0.62,
        level: 'MEDIUM',
        days_to_due: 4,
        reasons: [
          'Return weight entry (ent_009) is currently DISPUTED (730 mg gap)',
          'Settlement approval needed before final delivery & payment',
        ],
      };
    }
    if (order.status === 'DELIVERED') {
      return {
        order_id: orderId,
        risk_score: 0.04,
        level: 'LOW',
        days_to_due: 0,
        reasons: ['Delivered on schedule and dual-confirmed across all entries'],
      };
    }
    const dueMs = new Date(order.due_date).getTime() - Date.now();
    const daysToDue = Math.max(1, Math.round(dueMs / (1000 * 60 * 60 * 24)));
    return {
      order_id: orderId,
      risk_score: daysToDue <= 3 ? 0.55 : 0.19,
      level: daysToDue <= 3 ? 'MEDIUM' : 'LOW',
      days_to_due: daysToDue,
      reasons:
        daysToDue <= 3
          ? ['Due within 3 days with no return entry logged yet']
          : ['Comfortable buffer relative to karigar’s current open queue'],
    };
  },

  async reconcileDispute(payload: DisputeReconcileRequest): Promise<DisputeReconcileResponse> {
    await delay(220);
    const existing = state.settlements[payload.order_id];
    if (existing) {
      return structuredClone(existing);
    }

    const orderEntries = state.ledger.filter((e) => e.order_id === payload.order_id);
    const disputedEntries = orderEntries.filter((e) => e.status === 'DISPUTED');

    if (disputedEntries.length === 0) {
      const totalConfirmed = orderEntries
        .filter((e) => e.type === 'RETURN' || e.type === 'SCRAP')
        .reduce((acc, e) => acc + e.gold_weight_mg, 0);
      const settlement: DisputeReconcileResponse = {
        settlement_id: `set_${payload.order_id}`,
        order_id: payload.order_id,
        jeweller_total_mg: totalConfirmed,
        karigar_total_mg: totalConfirmed,
        diffs: [],
        proposed_adjustment_mg: 0,
        rationale:
          'All entries for this order match across both parties’ records. No adjustment required.',
        approvals: { jeweller: false, karigar: false },
        status: 'PROPOSED',
      };
      state.settlements[payload.order_id] = settlement;
      return structuredClone(settlement);
    }

    let jewellerTotal = 0;
    let karigarTotal = 0;
    const diffs = disputedEntries.map((entry) => {
      const claim = state.disputeClaims[entry.id];
      const karigarVal = claim ? claim.claimed_weight_mg : entry.gold_weight_mg;
      jewellerTotal += entry.gold_weight_mg;
      karigarTotal += karigarVal;
      return {
        entry_id: entry.id,
        field: 'gold_weight_mg',
        jeweller_value: entry.gold_weight_mg,
        karigar_value: karigarVal,
      };
    });

    const gapMg = karigarTotal - jewellerTotal;
    const proposedAdjustmentMg = Math.round(gapMg / 2);

    const settlement: DisputeReconcileResponse = {
      settlement_id: `set_${payload.order_id}_${Date.now().toString(36)}`,
      order_id: payload.order_id,
      jeweller_total_mg: jewellerTotal,
      karigar_total_mg: karigarTotal,
      diffs,
      proposed_adjustment_mg: proposedAdjustmentMg,
      rationale:
        payload.order_id === 'ord_iyer'
          ? 'The 730 mg gap on ent_009 aligns with unseparated kundan-wax & solder allowance on 22K Polki Jhumkas. Proposing a 50/50 split adjustment (+365 mg credit toward karigar return) subject to mutual sign-off; ledger remains unchanged until both approve.'
          : `Detected a ${Math.abs(gapMg)} mg discrepancy across disputed entries. Proposing a balanced midpoint adjustment (${proposedAdjustmentMg >= 0 ? '+' : ''}${proposedAdjustmentMg} mg) for mutual approval.`,
      approvals: { jeweller: false, karigar: false },
      status: 'PROPOSED',
    };
    state.settlements[payload.order_id] = settlement;
    return structuredClone(settlement);
  },

  async approveSettlement(
    settlementId: string,
    payload: ApproveSettlementRequest,
  ): Promise<DisputeReconcileResponse> {
    await delay(150);
    const settlement = Object.values(state.settlements).find(
      (s) => s.settlement_id === settlementId,
    );
    if (!settlement) {
      throw new Error(`Settlement ${settlementId} not found`);
    }
    if (payload.party === 'jeweller') {
      settlement.approvals.jeweller = true;
    } else {
      settlement.approvals.karigar = true;
    }
    if (settlement.approvals.jeweller && settlement.approvals.karigar) {
      settlement.status = 'SETTLED';
      for (const diff of settlement.diffs) {
        const entry = state.ledger.find((e) => e.id === diff.entry_id);
        if (entry && entry.status === 'DISPUTED') {
          entry.status = 'CONFIRMED';
          entry.confirmed_by_jeweller = true;
          entry.confirmed_by_karigar = true;
        }
      }
      // Append settlement adjustment record so history stays append-only and hash-chained
      const order = state.orders.find((o) => o.id === settlement.order_id);
      if (order && settlement.proposed_adjustment_mg !== 0) {
        const prevHash = state.ledger.at(-1)?.hash ?? GENESIS_HASH;
        const base = {
          id: `ent_${String(state.ledger.length + 1).padStart(3, '0')}`,
          order_id: order.id,
          karigar_id: order.karigar_id,
          jeweller_id: state.jeweller.id,
          type: 'SCRAP' as const,
          gold_weight_mg: Math.abs(settlement.proposed_adjustment_mg),
          amount_inr: null,
          purity: '22K',
          note: `Mutual settlement adjustment (${settlement.settlement_id}) approved by both parties`,
          created_by: 'jeweller' as const,
          status: 'CONFIRMED' as const,
          confirmed_by_jeweller: true,
          confirmed_by_karigar: true,
          created_at: new Date().toISOString(),
        };
        state.ledger.push({
          ...base,
          prev_hash: prevHash,
          hash: computeEntryHash(prevHash, base),
          is_simulated: true,
        });
      }
    }
    return structuredClone(settlement);
  },

  async getTrustRecord(karigarId: string, shared = false): Promise<TrustRecordResponse> {
    await delay(100);
    const base = state.trustBase[karigarId];
    if (!base) {
      throw new Error(`Karigar ${karigarId} not found`);
    }
    const shareConsent = Boolean(state.consents[karigarId]);
    if (shared && !shareConsent) {
      const err = new Error('Trust data is not shareable because share_consent is false') as Error & {
        status?: number;
      };
      err.status = 403;
      throw err;
    }
    return {
      ...base,
      share_consent: shareConsent,
    };
  },

  async updateConsent(karigarId: string, payload: ConsentRequest): Promise<TrustRecordResponse> {
    await delay(120);
    state.consents[karigarId] = payload.share;
    return this.getTrustRecord(karigarId);
  },

  async seedDemo(): Promise<DemoSeedResponse> {
    await delay(160);
    state = buildInitialState();
    return { ok: true };
  },
};
