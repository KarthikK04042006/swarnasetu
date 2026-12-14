import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Scale, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import type { KarigarTranslations } from '../../i18n/translations';
import type { LedgerEntry, Order } from '../../types/contract';
import { formatDateTimeShort, formatGrams, gramsToMg } from '../../utils/format';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../StateFeedback';
import { EntryTypeBadge } from '../StatusBadge';

interface KarigarPendingTabProps {
  t: KarigarTranslations;
  entries: LedgerEntry[];
  orders: Order[];
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export function KarigarPendingTab({
  t,
  entries,
  orders,
  isLoading,
  error,
  onRetry,
}: KarigarPendingTabProps) {
  const queryClient = useQueryClient();
  const [disputingId, setDisputingId] = useState<string | null>(null);
  const [claimedGrams, setClaimedGrams] = useState('');
  const [reason, setReason] = useState('');

  const confirmMutation = useMutation({
    mutationFn: (entryId: string) =>
      api.confirmLedgerEntry(entryId, { party: 'karigar' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
    },
  });

  const disputeMutation = useMutation({
    mutationFn: (payload: { id: string; claimedWeightMg: number; reason: string }) =>
      api.disputeLedgerEntry(payload.id, {
        party: 'karigar',
        claimed_weight_mg: payload.claimedWeightMg,
        reason: payload.reason,
      }),
    onSuccess: () => {
      setDisputingId(null);
      setClaimedGrams('');
      setReason('');
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
    },
  });

  if (isLoading) return <LoadingBlock message={t.loading} />;
  if (error) {
    return (
      <ErrorBlock
        title={t.errorTitle}
        message={error.message}
        onRetry={onRetry}
        retryLabel={t.retryBtn}
      />
    );
  }

  const pendingEntries = entries.filter(
    (e) => e.status === 'PENDING' && !e.confirmed_by_karigar,
  );

  const orderMap = new Map(orders.map((o) => [o.id, o]));

  return (
    <section aria-label={t.pendingTitle} className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#2B1B12]">{t.pendingTitle}</h2>
        <p className="text-sm text-[#5B3E2B]">{t.pendingSubtitle}</p>
      </div>

      {pendingEntries.length === 0 ? (
        <EmptyBlock title={t.pendingEmpty} />
      ) : (
        <div className="space-y-3">
          {pendingEntries.map((entry) => {
            const order = orderMap.get(entry.order_id);
            const isDisputing = disputingId === entry.id;

            return (
              <article
                key={entry.id}
                className="rounded-2xl bg-white border-2 border-[#C99A2E]/60 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <EntryTypeBadge type={entry.type} />
                    <h3 className="text-base font-bold text-[#2B1B12] mt-1.5">
                      {order ? `${order.customer_label} — ${order.item}` : entry.order_id}
                    </h3>
                  </div>
                  <span className="text-xs text-[#6B4F3A]">
                    {formatDateTimeShort(entry.created_at)}
                  </span>
                </div>

                <div className="rounded-xl bg-[#FBF4DF] border border-[#C99A2E]/40 p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-[#5B3E2B]">
                    <Scale className="w-5 h-5 text-[#C99A2E]" />
                    <span>{entry.purity}</span>
                  </div>
                  <span className="text-2xl font-bold text-[#2B1B12] tabular-nums">
                    {formatGrams(entry.gold_weight_mg)}
                  </span>
                </div>

                {entry.note && (
                  <p className="text-sm text-[#3E291C] bg-[#FAF7F2] rounded-xl px-3 py-2 border border-[#E5DAC8]">
                    {entry.note}
                  </p>
                )}

                {!isDisputing ? (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      disabled={confirmMutation.isPending}
                      onClick={() => confirmMutation.mutate(entry.id)}
                      className="py-3.5 px-4 rounded-xl bg-[#24614B] hover:bg-[#1C4D3B] disabled:opacity-50 text-white font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-5 h-5" />
                      <span>{t.confirmBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDisputingId(entry.id);
                        setClaimedGrams((entry.gold_weight_mg / 1000).toFixed(3));
                      }}
                      className="py-3.5 px-4 rounded-xl bg-[#F9E6E8] hover:bg-[#F3D1D5] text-[#7A1F28] border border-[#7A1F28]/30 font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <AlertCircle className="w-5 h-5" />
                      <span>{t.disputeBtn}</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#F9E6E8]/60 border border-[#7A1F28]/30 p-3.5 space-y-3">
                    <p className="text-sm font-bold text-[#7A1F28]">{t.disputePromptTitle}</p>
                    <div>
                      <label className="block text-xs font-semibold text-[#5B3E2B] mb-1">
                        {t.claimedWeightLabel}
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        value={claimedGrams}
                        onChange={(e) => setClaimedGrams(e.target.value)}
                        className="w-full rounded-xl border border-[#D6C6AE] bg-white px-3 py-2.5 text-base font-bold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5B3E2B] mb-1">
                        {t.disputeReasonLabel}
                      </label>
                      <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g. Scale showed different weight"
                        className="w-full rounded-xl border border-[#D6C6AE] bg-white px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDisputingId(null)}
                        className="py-3 px-3 rounded-xl bg-white border border-[#D6C6AE] text-sm font-bold text-[#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>{t.cancelBtn}</span>
                      </button>
                      <button
                        type="button"
                        disabled={disputeMutation.isPending || gramsToMg(claimedGrams) <= 0}
                        onClick={() =>
                          disputeMutation.mutate({
                            id: entry.id,
                            claimedWeightMg: gramsToMg(claimedGrams),
                            reason: reason.trim() || 'Weight mismatch reported by karigar',
                          })
                        }
                        className="py-3 px-3 rounded-xl bg-[#7A1F28] hover:bg-[#5E161E] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                      >
                        {t.submitDisputeBtn}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
