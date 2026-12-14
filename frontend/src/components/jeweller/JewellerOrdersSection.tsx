import { ChevronDown, ChevronRight, Clock, Scale } from 'lucide-react';
import { Fragment, useState } from 'react';
import type { DeliveryRiskResponse, Karigar, LedgerEntry, Order } from '../../types/contract';
import { formatDateShort, formatGrams } from '../../utils/format';
import { EmptyBlock } from '../StateFeedback';
import { OrderStatusBadge, RiskLevelBadge } from '../StatusBadge';

interface JewellerOrdersSectionProps {
  orders: Order[];
  karigars: Karigar[];
  riskByOrderId: Record<string, DeliveryRiskResponse | undefined>;
  ledger: LedgerEntry[];
  onJumpToDispute: (orderId: string) => void;
}

export function JewellerOrdersSection({
  orders,
  karigars,
  riskByOrderId,
  ledger,
  onJumpToDispute,
}: JewellerOrdersSectionProps) {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>('ord_sharma');

  const karigarMap = new Map(karigars.map((k) => [k.id, k]));

  if (orders.length === 0) {
    return (
      <EmptyBlock
        title="No orders yet"
        subtitle="Create a new order and issue gold to get started."
      />
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E5DAC8] shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E5DAC8] flex flex-wrap items-center justify-between gap-2 bg-[#FAF7F2]">
        <div>
          <h2 className="text-lg font-bold text-[#2B1B12]">Orders &amp; Delivery Risk</h2>
          <p className="text-xs text-[#6B4F3A]">
            Click or hover any row to inspect the delivery-risk agent’s reasons.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F3ECE1] text-[#5B3E2B]">
          {orders.length} total orders
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5DAC8] text-[11px] font-bold uppercase tracking-wider text-[#6B4F3A] bg-[#FAF7F2]/60">
              <th className="py-3 px-4 w-8" />
              <th className="py-3 px-4">Order / Customer</th>
              <th className="py-3 px-4">Karigar</th>
              <th className="py-3 px-4 text-right">Issued Gold</th>
              <th className="py-3 px-4">Due Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Delivery Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE7DA] text-sm">
            {orders.map((order) => {
              const karigar = karigarMap.get(order.karigar_id);
              const risk = riskByOrderId[order.id];
              const isExpanded = expandedOrderId === order.id;
              const hasDispute = ledger.some(
                (e) => e.order_id === order.id && e.status === 'DISPUTED',
              );

              return (
                <Fragment key={order.id}>
                  <tr
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    title={risk?.reasons.join(' • ') ?? 'Loading risk details…'}
                    className={`cursor-pointer transition-colors hover:bg-[#FBF4DF]/50 ${
                      isExpanded ? 'bg-[#FBF4DF]/40' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 text-[#6B4F3A]">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#2B1B12]">{order.customer_label}</div>
                      <div className="text-xs text-[#6B4F3A]">{order.item}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#2B1B12]">
                        {karigar?.name ?? order.karigar_id}
                      </div>
                      <div className="text-xs text-[#8C6D53]">{karigar?.phone_masked}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#2B1B12] tabular-nums">
                      {formatGrams(order.issued_weight_mg)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#2B1B12]">
                        {formatDateShort(order.due_date)}
                      </div>
                      {risk && order.status !== 'DELIVERED' && (
                        <div className="text-xs text-[#6B4F3A] flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{risk.days_to_due}d remaining</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        {hasDispute && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onJumpToDispute(order.id);
                            }}
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#F9E6E8] text-[#7A1F28] border border-[#7A1F28]/30 hover:bg-[#F3D1D5] cursor-pointer"
                          >
                            Disputed • Reconcile →
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {risk ? (
                        <div className="flex items-center gap-2">
                          <RiskLevelBadge level={risk.level} />
                          <span className="text-xs font-mono text-[#6B4F3A]">
                            {Math.round(risk.risk_score * 100)}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-[#8C6D53]">Scoring…</span>
                      )}
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[#FAF7F2]">
                      <td colSpan={7} className="px-6 py-4 border-t border-[#EFE7DA]">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1.5 max-w-2xl">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#6B4F3A]">
                              Delivery-Risk Rationale ({risk?.level ?? '…'})
                            </p>
                            {risk && risk.reasons.length > 0 ? (
                              <ul className="list-disc list-inside text-sm text-[#3E291C] space-y-1">
                                {risk.reasons.map((reason) => (
                                  <li key={reason}>{reason}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-sm text-[#6B4F3A]">
                                Loading agent explanation…
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-[#5B3E2B] bg-white border border-[#E5DAC8] rounded-xl px-3 py-2">
                            <Scale className="w-4 h-4 text-[#C99A2E]" />
                            <span>
                              Order ID: <code className="font-mono">{order.id}</code>
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
