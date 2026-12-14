import { CalendarClock, Mic, Package, Scale } from 'lucide-react';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../StateFeedback';
import { OrderStatusBadge } from '../StatusBadge';
import type { KarigarTranslations } from '../../i18n/translations';
import type { Order } from '../../types/contract';
import { formatDateShort, formatGrams } from '../../utils/format';

interface KarigarOrdersTabProps {
  t: KarigarTranslations;
  orders: Order[];
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  onGoToVoice: () => void;
}

function getDaysDiff(isoDate: string): number {
  const target = new Date(isoDate);
  const now = new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.ceil((target.getTime() - now.getTime()) / msPerDay);
}

export function KarigarOrdersTab({
  t,
  orders,
  isLoading,
  error,
  onRetry,
  onGoToVoice,
}: KarigarOrdersTabProps) {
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

  const openOrders = orders.filter((o) => o.status !== 'DELIVERED');
  const displayOrders = openOrders.length > 0 ? openOrders : orders;

  if (displayOrders.length === 0) {
    return <EmptyBlock title={t.openOrdersEmpty} />;
  }

  return (
    <section aria-label={t.openOrdersTitle} className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#2B1B12]">{t.openOrdersTitle}</h2>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F3ECE1] text-[#5B3E2B]">
          {openOrders.length}
        </span>
      </div>

      <div className="space-y-3">
        {displayOrders.map((order) => {
          const days = getDaysDiff(order.due_date);
          const isUrgent = order.status !== 'DELIVERED' && days <= 2;
          const dueBadgeText =
            days === 0
              ? t.dueToday
              : days > 0
                ? `${days} ${t.dueInDays}`
                : `${Math.abs(days)} ${t.overdueDays}`;

          const statusLabel =
            order.status === 'OPEN'
              ? t.statusOpen
              : order.status === 'DELIVERED'
                ? t.statusDelivered
                : t.statusLate;

          return (
            <article
              key={order.id}
              className="rounded-2xl bg-white border border-[#E5DAC8] p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#FBF4DF] border border-[#C99A2E]/40 text-[#7A5912] flex items-center justify-center shrink-0">
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#2B1B12] leading-snug">
                      {order.customer_label}
                    </h3>
                    <p className="text-sm text-[#5B3E2B]">{order.item}</p>
                  </div>
                </div>
                <OrderStatusBadge status={order.status} label={statusLabel} />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] px-3 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-[#6B4F3A]">
                    <Scale className="w-3.5 h-3.5 text-[#C99A2E]" />
                    <span>{t.issuedGold}</span>
                  </div>
                  <p className="text-lg font-bold text-[#2B1B12] tabular-nums mt-0.5">
                    {formatGrams(order.issued_weight_mg)}
                  </p>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2.5 ${
                    isUrgent
                      ? 'bg-[#F9E6E8] border-[#7A1F28]/30'
                      : 'bg-[#FAF7F2] border-[#E5DAC8]'
                  }`}
                >
                  <div
                    className={`flex items-center gap-1.5 text-xs ${
                      isUrgent ? 'text-[#7A1F28]' : 'text-[#6B4F3A]'
                    }`}
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>{t.dueLabel}</span>
                  </div>
                  <p
                    className={`text-sm font-bold mt-0.5 ${
                      isUrgent ? 'text-[#7A1F28]' : 'text-[#2B1B12]'
                    }`}
                  >
                    {dueBadgeText}
                  </p>
                  <p className="text-[11px] text-[#6B4F3A]">{formatDateShort(order.due_date)}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onGoToVoice}
                className="w-full py-3 px-4 rounded-xl bg-[#2B1B12] hover:bg-[#3E291C] text-[#FBF4DF] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Mic className="w-4 h-4 text-[#D8AD46]" />
                <span>{t.navVoice}</span>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
