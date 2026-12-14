import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Lock, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { useState } from 'react';
import { ApiError, api } from '../../api/client';
import type { KarigarTranslations } from '../../i18n/translations';
import type { LedgerEntry, Order } from '../../types/contract';
import { formatDateTimeShort, formatGrams, formatInr } from '../../utils/format';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../StateFeedback';
import { EntryTypeBadge, LedgerStatusBadge } from '../StatusBadge';

interface KarigarAccountTabProps {
  t: KarigarTranslations;
  karigarId: string;
  entries: LedgerEntry[];
  orders: Order[];
  ledgerLoading: boolean;
  ledgerError: Error | null;
  onRetryLedger: () => void;
}

export function KarigarAccountTab({
  t,
  karigarId,
  entries,
  orders,
  ledgerLoading,
  ledgerError,
  onRetryLedger,
}: KarigarAccountTabProps) {
  const queryClient = useQueryClient();
  const [sharedProbe, setSharedProbe] = useState<{
    karigarId: string;
    ok: boolean;
    message: string;
  } | null>(null);

  const trustQuery = useQuery({
    queryKey: ['trust-record', karigarId],
    queryFn: () => api.getTrustRecord(karigarId, false),
  });

  const consentMutation = useMutation({
    mutationFn: (share: boolean) => api.updateConsent(karigarId, { share }),
    onSuccess: (updated) => {
      queryClient.setQueryData(['trust-record', karigarId], updated);
      setSharedProbe(null);
    },
  });

  const sharedCheckMutation = useMutation({
    mutationFn: () => api.getTrustRecord(karigarId, true),
    onSuccess: () => {
      setSharedProbe({
        karigarId,
        ok: true,
        message: t.sharedAccessAllowed,
      });
    },
    onError: (err) => {
      const status = err instanceof ApiError ? err.status : (err as { status?: number }).status;
      setSharedProbe({
        karigarId,
        ok: false,
        message:
          status === 403
            ? `${t.sharedAccessBlocked} (${err.message})`
            : err.message,
      });
    },
  });

  const orderMap = new Map(orders.map((o) => [o.id, o]));

  const typeLabel = (type: LedgerEntry['type']) => {
    switch (type) {
      case 'ISSUE':
        return t.entryTypeIssue;
      case 'RETURN':
        return t.entryTypeReturn;
      case 'SCRAP':
        return t.entryTypeScrap;
      case 'PAYMENT':
        return t.entryTypePayment;
    }
  };

  const statusLabel = (status: LedgerEntry['status']) => {
    switch (status) {
      case 'CONFIRMED':
        return t.statusConfirmed;
      case 'PENDING':
        return t.statusPending;
      case 'DISPUTED':
        return t.statusDisputed;
    }
  };

  return (
    <section aria-label={t.accountTitle} className="space-y-5">
      <h2 className="text-xl font-bold text-[#2B1B12]">{t.accountTitle}</h2>

      {trustQuery.isLoading ? (
        <LoadingBlock message={t.loading} />
      ) : trustQuery.error ? (
        <ErrorBlock
          title={t.errorTitle}
          message={(trustQuery.error as Error).message}
          onRetry={() => trustQuery.refetch()}
          retryLabel={t.retryBtn}
        />
      ) : trustQuery.data ? (
        <div className="rounded-2xl bg-[#2B1B12] text-white p-5 shadow-md border border-[#C99A2E]/40 space-y-4">
          <div className="flex items-center gap-2.5">
            <Award className="w-6 h-6 text-[#D8AD46]" />
            <h3 className="text-base font-bold text-[#FBF4DF]">{t.trustCardTitle}</h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#3E291C] p-3 border border-[#C99A2E]/25">
              <p className="text-xs text-[#D6C6AE]">{t.ordersDelivered}</p>
              <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                {trustQuery.data.orders_delivered}
              </p>
            </div>
            <div className="rounded-xl bg-[#3E291C] p-3 border border-[#C99A2E]/25">
              <p className="text-xs text-[#D6C6AE]">{t.onTimeRate}</p>
              <p className="text-2xl font-bold text-[#7DE0B8] tabular-nums mt-0.5">
                {Math.round(trustQuery.data.on_time_rate * 100)}%
              </p>
            </div>
            <div className="rounded-xl bg-[#3E291C] p-3 border border-[#C99A2E]/25">
              <p className="text-xs text-[#D6C6AE]">{t.disputeRate}</p>
              <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
                {(trustQuery.data.dispute_rate * 100).toFixed(1)}%
              </p>
            </div>
            <div className="rounded-xl bg-[#3E291C] p-3 border border-[#C99A2E]/25">
              <p className="text-xs text-[#D6C6AE]">{t.avgWastage}</p>
              <p className="text-2xl font-bold text-[#F2DFAC] tabular-nums mt-0.5">
                {trustQuery.data.avg_wastage_pct.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#1D110A] border border-[#C99A2E]/35 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#FBF4DF]">
                  {trustQuery.data.share_consent ? (
                    <Unlock className="w-4 h-4 text-[#7DE0B8]" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#D8AD46]" />
                  )}
                  <span>{t.consentTitle}</span>
                </div>
                <p className="text-xs text-[#D6C6AE]">{t.consentDescription}</p>
                <p
                  className={`text-xs font-semibold pt-1 ${
                    trustQuery.data.share_consent ? 'text-[#7DE0B8]' : 'text-[#F2DFAC]'
                  }`}
                >
                  {trustQuery.data.share_consent ? t.consentShared : t.consentPrivate}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={trustQuery.data.share_consent}
                disabled={consentMutation.isPending}
                onClick={() => consentMutation.mutate(!trustQuery.data.share_consent)}
                className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  trustQuery.data.share_consent ? 'bg-[#24614B]' : 'bg-[#5B3E2B]'
                }`}
              >
                <span
                  className={`inline-block h-7 w-7 transform rounded-full bg-white shadow transition-transform ${
                    trustQuery.data.share_consent ? 'translate-x-8' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="pt-2 border-t border-[#C99A2E]/20 space-y-2">
              <button
                type="button"
                disabled={sharedCheckMutation.isPending}
                onClick={() => sharedCheckMutation.mutate()}
                className="w-full py-2 px-3 rounded-lg bg-[#3E291C] hover:bg-[#5B3E2B] text-xs font-semibold text-[#F2DFAC] border border-[#C99A2E]/30 cursor-pointer"
              >
                {t.testSharedAccessBtn}
              </button>
              {sharedProbe && sharedProbe.karigarId === karigarId && (
                <div
                  role="status"
                  className={`rounded-lg px-3 py-2 text-xs font-semibold flex items-start gap-2 ${
                    sharedProbe.ok
                      ? 'bg-[#24614B]/30 text-[#7DE0B8] border border-[#7DE0B8]/30'
                      : 'bg-[#7A1F28]/60 text-[#F9E6E8] border border-[#F9E6E8]/30'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{sharedProbe.message}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#2B1B12] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#24614B]" />
            <span>{t.myLedgerTitle}</span>
          </h3>
          <span className="text-xs font-semibold text-[#5B3E2B]">{entries.length}</span>
        </div>

        {ledgerLoading ? (
          <LoadingBlock message={t.loading} />
        ) : ledgerError ? (
          <ErrorBlock
            title={t.errorTitle}
            message={ledgerError.message}
            onRetry={onRetryLedger}
            retryLabel={t.retryBtn}
          />
        ) : entries.length === 0 ? (
          <EmptyBlock title={t.myLedgerEmpty} />
        ) : (
          <div className="space-y-2.5">
            {[...entries].reverse().map((entry) => {
              const order = orderMap.get(entry.order_id);
              return (
                <article
                  key={entry.id}
                  className="rounded-2xl bg-white border border-[#E5DAC8] p-3.5 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <EntryTypeBadge type={entry.type} label={typeLabel(entry.type)} />
                    <LedgerStatusBadge status={entry.status} label={statusLabel(entry.status)} />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#2B1B12]">
                      {order ? order.customer_label : entry.order_id}
                    </p>
                    <p className="text-lg font-bold text-[#2B1B12] tabular-nums">
                      {entry.type === 'PAYMENT'
                        ? formatInr(entry.amount_inr)
                        : formatGrams(entry.gold_weight_mg)}
                    </p>
                  </div>
                  {entry.note && <p className="text-xs text-[#5B3E2B]">{entry.note}</p>}
                  <p className="text-[11px] text-[#8C6D53]">
                    {formatDateTimeShort(entry.created_at)} • {entry.purity}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
