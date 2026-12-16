import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, CheckCircle2, Scale, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import type {
  DisputeReconcileResponse,
  Karigar,
  LedgerEntry,
  Order,
  PartyRole,
} from '../../types/contract';
import { formatGrams, formatMgWithGrams } from '../../utils/format';
import { EmptyBlock } from '../StateFeedback';

interface JewellerDisputeSectionProps {
  orders: Order[];
  karigars: Karigar[];
  ledger: LedgerEntry[];
  selectedOrderId: string;
  onSelectOrderId: (orderId: string) => void;
}

function formatDiffValue(field: string, value: string | number): string {
  if (typeof value === 'number' && field.includes('mg')) {
    return formatMgWithGrams(value);
  }
  return String(value);
}

export function JewellerDisputeSection({
  orders,
  karigars,
  ledger,
  selectedOrderId,
  onSelectOrderId,
}: JewellerDisputeSectionProps) {
  const queryClient = useQueryClient();
  const disputedOrderIds = new Set(
    ledger.filter((e) => e.status === 'DISPUTED').map((e) => e.order_id),
  );

  const [settlement, setSettlement] = useState<DisputeReconcileResponse | null>(null);

  const effectiveOrderId =
    selectedOrderId ||
    settlement?.order_id ||
    orders.find((o) => disputedOrderIds.has(o.id))?.id ||
    orders[0]?.id ||
    '';

  const reconcileMutation = useMutation({
    mutationFn: (orderId: string) => api.reconcileDispute({ order_id: orderId }),
    onSuccess: (res) => {
      onSelectOrderId(res.order_id);
      setSettlement(res);
    },
  });

  const approveMutation = useMutation({
    mutationFn: (party: PartyRole) => {
      if (!settlement) throw new Error('No active settlement');
      return api.approveSettlement(settlement.settlement_id, { party });
    },
    onSuccess: (res) => {
      setSettlement(res);
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-risk'] });
    },
  });

  const karigarMap = new Map(karigars.map((k) => [k.id, k]));

  if (orders.length === 0) {
    return <EmptyBlock title="No orders available for reconciliation" />;
  }

  const selectedOrder = orders.find((o) => o.id === effectiveOrderId);
  const selectedKarigar = selectedOrder ? karigarMap.get(selectedOrder.karigar_id) : undefined;
  const activeSettlement =
    settlement && settlement.order_id === effectiveOrderId ? settlement : null;

  return (
    <div className="bg-white rounded-2xl border border-[#E5DAC8] shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E5DAC8] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#2B1B12]">
            AI Dispute Reconciliation &amp; Dual Settlement
          </h2>
          <p className="text-xs text-[#6B4F3A]">
            AI compares both parties’ versions and proposes an adjustment. Nothing is final until
            both jeweller and karigar approve.
          </p>
        </div>
        {disputedOrderIds.size > 0 && (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F9E6E8] text-[#7A1F28] border border-[#7A1F28]/30">
            {disputedOrderIds.size} order with active dispute
          </span>
        )}
      </div>

      <div className="p-5 space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[240px]">
            <label className="block text-xs font-bold text-[#5B3E2B] mb-1">
              Select Order to Reconcile
            </label>
            <select
              value={effectiveOrderId}
              onChange={(e) => {
                onSelectOrderId(e.target.value);
                setSettlement(null);
              }}
              className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm font-medium"
            >
              {orders.map((o) => {
                const isDisputed = disputedOrderIds.has(o.id);
                const kName = karigarMap.get(o.karigar_id)?.name ?? o.karigar_id;
                return (
                  <option key={o.id} value={o.id}>
                    {isDisputed ? '[DISPUTED] ' : ''}
                    {o.customer_label} — {o.item} ({kName})
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            disabled={!effectiveOrderId || reconcileMutation.isPending}
            onClick={() => reconcileMutation.mutate(effectiveOrderId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B1B12] hover:bg-[#3E291C] disabled:opacity-50 text-[#FBF4DF] text-sm font-bold border border-[#C99A2E]/40 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#D8AD46]" />
            <span>
              {reconcileMutation.isPending ? 'Reconciling…' : 'Run Dispute Reconcile Agent'}
            </span>
          </button>
        </div>

        {reconcileMutation.error && (
          <div className="rounded-xl bg-[#F9E6E8] border border-[#7A1F28]/30 p-3 text-sm text-[#7A1F28] font-semibold">
            {(reconcileMutation.error as Error).message}
          </div>
        )}

        {activeSettlement && (
          <div className="space-y-4 border-t border-[#E5DAC8] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#C99A2E]" />
                <span className="text-sm font-bold text-[#2B1B12]">
                  Settlement Proposal{' '}
                  <code className="font-mono text-xs text-[#6B4F3A]">
                    ({activeSettlement.settlement_id})
                  </code>
                </span>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  activeSettlement.status === 'SETTLED'
                    ? 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/30'
                    : 'bg-[#FCEFD8] text-[#9A5211] border-[#B36217]/30'
                }`}
              >
                STATUS: {activeSettlement.status}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] p-4">
                <p className="text-xs font-bold uppercase text-[#6B4F3A]">Jeweller Record</p>
                <p className="text-2xl font-bold text-[#2B1B12] tabular-nums mt-1">
                  {formatGrams(activeSettlement.jeweller_total_mg)}
                </p>
                <p className="text-xs text-[#8C6D53] tabular-nums">
                  {activeSettlement.jeweller_total_mg.toLocaleString('en-IN')} mg
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] p-4">
                <p className="text-xs font-bold uppercase text-[#6B4F3A]">
                  Karigar Record ({selectedKarigar?.name ?? 'Karigar'})
                </p>
                <p className="text-2xl font-bold text-[#2B1B12] tabular-nums mt-1">
                  {formatGrams(activeSettlement.karigar_total_mg)}
                </p>
                <p className="text-xs text-[#8C6D53] tabular-nums">
                  {activeSettlement.karigar_total_mg.toLocaleString('en-IN')} mg
                </p>
              </div>

              <div className="rounded-xl bg-[#FBF4DF] border border-[#C99A2E]/45 p-4">
                <p className="text-xs font-bold uppercase text-[#7A5912]">
                  Proposed Adjustment
                </p>
                <p className="text-2xl font-bold text-[#2B1B12] tabular-nums mt-1">
                  {activeSettlement.proposed_adjustment_mg >= 0 ? '+' : ''}
                  {formatGrams(activeSettlement.proposed_adjustment_mg)}
                </p>
                <p className="text-xs text-[#7A5912] tabular-nums">
                  {activeSettlement.proposed_adjustment_mg >= 0 ? '+' : ''}
                  {activeSettlement.proposed_adjustment_mg.toLocaleString('en-IN')} mg
                </p>
              </div>
            </div>

            {activeSettlement.diffs.length > 0 && (
              <div className="rounded-xl border border-[#E5DAC8] overflow-hidden">
                <div className="px-4 py-2.5 bg-[#FAF7F2] border-b border-[#E5DAC8] flex items-center gap-2 text-xs font-bold uppercase text-[#5B3E2B]">
                  <ArrowLeftRight className="w-4 h-4 text-[#C99A2E]" />
                  <span>Side-by-Side Entry Diff</span>
                </div>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5DAC8] text-[11px] uppercase text-[#6B4F3A] bg-white">
                      <th className="py-2.5 px-4">Entry ID</th>
                      <th className="py-2.5 px-4">Field</th>
                      <th className="py-2.5 px-4">Jeweller Version</th>
                      <th className="py-2.5 px-4">Karigar Version</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE7DA]">
                    {activeSettlement.diffs.map((diff) => (
                      <tr key={`${diff.entry_id}-${diff.field}`} className="bg-white">
                        <td className="py-2.5 px-4 font-mono text-xs font-semibold">
                          {diff.entry_id}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#5B3E2B]">
                          {diff.field}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#7A1F28] tabular-nums">
                          {formatDiffValue(diff.field, diff.jeweller_value)}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#24614B] tabular-nums">
                          {formatDiffValue(diff.field, diff.karigar_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B4F3A] mb-1">
                Agent Rationale (Proposal Only)
              </p>
              <p className="text-sm text-[#2B1B12] leading-relaxed">{activeSettlement.rationale}</p>
            </div>

            {approveMutation.error && (
              <div className="rounded-xl bg-[#F9E6E8] border border-[#7A1F28]/30 p-3 text-sm text-[#7A1F28] font-semibold">
                {(approveMutation.error as Error).message}
              </div>
            )}

            <div className="rounded-xl bg-[#2B1B12] text-white p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#FBF4DF]">
                  Mutual Sign-Off Required
                </p>
                <p className="text-xs text-[#D6C6AE]">
                  Jeweller: {activeSettlement.approvals.jeweller ? 'Approved ✓' : 'Waiting'} • Karigar:{' '}
                  {activeSettlement.approvals.karigar ? 'Approved ✓' : 'Waiting'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={
                    activeSettlement.approvals.jeweller ||
                    activeSettlement.status === 'SETTLED' ||
                    approveMutation.isPending
                  }
                  onClick={() => approveMutation.mutate('jeweller')}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    activeSettlement.approvals.jeweller
                      ? 'bg-[#24614B] text-white opacity-90 cursor-default'
                      : 'bg-[#C99A2E] hover:bg-[#D8AD46] text-[#1D110A] disabled:opacity-50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {activeSettlement.approvals.jeweller
                      ? 'Jeweller Approved'
                      : 'Approve as Jeweller'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    activeSettlement.approvals.karigar ||
                    activeSettlement.status === 'SETTLED' ||
                    approveMutation.isPending
                  }
                  onClick={() => approveMutation.mutate('karigar')}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    activeSettlement.approvals.karigar
                      ? 'bg-[#24614B] text-white opacity-90 cursor-default'
                      : 'bg-[#3E291C] hover:bg-[#5B3E2B] text-[#FBF4DF] border border-[#C99A2E]/40 disabled:opacity-50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {activeSettlement.approvals.karigar
                      ? 'Karigar Approved'
                      : 'Approve as Karigar'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
