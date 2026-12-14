import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Link2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import type {
  Karigar,
  LedgerEntry,
  LedgerEntryStatus,
  LedgerEntryType,
  LedgerVerifyResponse,
  Order,
} from '../../types/contract';
import {
  formatDateTimeShort,
  formatGrams,
  formatInr,
  shortHash,
} from '../../utils/format';
import { EmptyBlock } from '../StateFeedback';
import { EntryTypeBadge, LedgerStatusBadge } from '../StatusBadge';

interface JewellerLedgerSectionProps {
  entries: LedgerEntry[];
  orders: Order[];
  karigars: Karigar[];
}

export function JewellerLedgerSection({
  entries,
  orders,
  karigars,
}: JewellerLedgerSectionProps) {
  const queryClient = useQueryClient();
  const [karigarFilter, setKarigarFilter] = useState('ALL');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | LedgerEntryType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LedgerEntryStatus>('ALL');
  const [sortNewest, setSortNewest] = useState(true);
  const [verifyResult, setVerifyResult] = useState<LedgerVerifyResponse | null>(null);

  const verifyMutation = useMutation({
    mutationFn: () => api.verifyLedger(),
    onSuccess: (res) => setVerifyResult(res),
  });

  const confirmMutation = useMutation({
    mutationFn: (entryId: string) =>
      api.confirmLedgerEntry(entryId, { party: 'jeweller' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
    },
  });

  const orderMap = new Map(orders.map((o) => [o.id, o]));
  const karigarMap = new Map(karigars.map((k) => [k.id, k]));

  const filteredBase = entries.filter((entry) => {
    if (karigarFilter !== 'ALL' && entry.karigar_id !== karigarFilter) return false;
    if (orderFilter !== 'ALL' && entry.order_id !== orderFilter) return false;
    if (typeFilter !== 'ALL' && entry.type !== typeFilter) return false;
    if (statusFilter !== 'ALL' && entry.status !== statusFilter) return false;
    return true;
  });
  const filtered = sortNewest ? [...filteredBase].reverse() : filteredBase;

  return (
    <div className="bg-white rounded-2xl border border-[#E5DAC8] shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E5DAC8] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#2B1B12]">
            Shared Append-Only Ledger
          </h2>
          <p className="text-xs text-[#6B4F3A]">
            Hash-chained history; every entry requires confirmation from both jeweller and karigar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSortNewest((prev) => !prev)}
            className="px-3 py-2 rounded-xl bg-white hover:bg-[#F3ECE1] text-[#2B1B12] text-xs font-bold border border-[#D6C6AE] transition-colors cursor-pointer"
          >
            Order: {sortNewest ? 'Newest first' : 'Oldest first'}
          </button>
          <button
            type="button"
            onClick={() => verifyMutation.mutate()}
            disabled={verifyMutation.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2B1B12] hover:bg-[#3E291C] text-[#FBF4DF] text-xs font-bold border border-[#C99A2E]/40 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Link2 className="w-4 h-4 text-[#D8AD46]" />
            <span>
              {verifyMutation.isPending ? 'Verifying chain…' : 'Verify ledger integrity'}
            </span>
          </button>
        </div>
      </div>

      {verifyResult && (
        <div
          role="status"
          className={`px-5 py-3 border-b flex items-center justify-between gap-3 text-sm font-semibold ${
            verifyResult.valid
              ? 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/20'
              : 'bg-[#F9E6E8] text-[#7A1F28] border-[#7A1F28]/30'
          }`}
        >
          <div className="flex items-center gap-2">
            {verifyResult.valid ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <ShieldAlert className="w-5 h-5" />
            )}
            <span>
              {verifyResult.valid
                ? `PASS — Hash chain verified intact across ${entries.length} entries (0 tampering detected).`
                : `FAIL — Hash chain broken at entry ${verifyResult.broken_at_entry_id ?? 'unknown'}.`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setVerifyResult(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {verifyMutation.error && (
        <div className="px-5 py-2.5 bg-[#F9E6E8] text-[#7A1F28] text-xs font-semibold border-b border-[#7A1F28]/20">
          Verification error: {(verifyMutation.error as Error).message}
        </div>
      )}

      <div className="px-5 py-3 border-b border-[#E5DAC8] bg-white grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-bold uppercase text-[#6B4F3A] mb-1">
            Karigar
          </label>
          <select
            value={karigarFilter}
            onChange={(e) => setKarigarFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D6C6AE] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Karigars</option>
            {karigars.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#6B4F3A] mb-1">
            Order
          </label>
          <select
            value={orderFilter}
            onChange={(e) => setOrderFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D6C6AE] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Orders</option>
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.id} — {o.customer_label} ({o.item})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#6B4F3A] mb-1">
            Entry Type
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | LedgerEntryType)}
            className="w-full rounded-lg border border-[#D6C6AE] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Types</option>
            <option value="ISSUE">ISSUE</option>
            <option value="RETURN">RETURN</option>
            <option value="SCRAP">SCRAP</option>
            <option value="PAYMENT">PAYMENT</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#6B4F3A] mb-1">
            Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | LedgerEntryStatus)}
            className="w-full rounded-lg border border-[#D6C6AE] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="PENDING">PENDING</option>
            <option value="DISPUTED">DISPUTED</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6">
          <EmptyBlock
            title="No ledger entries match these filters"
            subtitle="Clear one of the filters above to view the full transaction trail."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5DAC8] text-[11px] font-bold uppercase tracking-wider text-[#6B4F3A] bg-[#FAF7F2]/60">
                <th className="py-3 px-4">Entry &amp; Time</th>
                <th className="py-3 px-4">Order / Karigar</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Weight / Amount</th>
                <th className="py-3 px-4">Note</th>
                <th className="py-3 px-4">Signatures</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Hash Chain</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7DA] text-sm">
              {filtered.map((entry) => {
                const order = orderMap.get(entry.order_id);
                const karigar = karigarMap.get(entry.karigar_id);
                const needsJewellerConfirm =
                  entry.status === 'PENDING' && !entry.confirmed_by_jeweller;

                return (
                  <tr key={entry.id} className="hover:bg-[#FAF7F2]/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-[#2B1B12]">
                        {entry.id}
                      </div>
                      <div className="text-[11px] text-[#8C6D53]">
                        {formatDateTimeShort(entry.created_at)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#2B1B12]">
                        {order ? `${order.customer_label} (${entry.order_id})` : entry.order_id}
                      </div>
                      <div className="text-xs text-[#6B4F3A]">
                        {karigar?.name ?? entry.karigar_id} • by {entry.created_by}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <EntryTypeBadge type={entry.type} />
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#2B1B12] tabular-nums whitespace-nowrap">
                      {entry.type === 'PAYMENT'
                        ? formatInr(entry.amount_inr)
                        : `${formatGrams(entry.gold_weight_mg)} (${entry.purity})`}
                    </td>
                    <td className="py-3 px-4 max-w-xs text-xs text-[#3E291C]">
                      {entry.note || '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={
                            entry.confirmed_by_jeweller
                              ? 'text-[#24614B] font-semibold'
                              : 'text-[#9A5211]'
                          }
                        >
                          Jeweller: {entry.confirmed_by_jeweller ? '✓ Signed' : 'Pending'}
                        </span>
                        <span
                          className={
                            entry.confirmed_by_karigar
                              ? 'text-[#24614B] font-semibold'
                              : 'text-[#9A5211]'
                          }
                        >
                          Karigar: {entry.confirmed_by_karigar ? '✓ Signed' : 'Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1.5">
                        <LedgerStatusBadge status={entry.status} />
                        {needsJewellerConfirm && (
                          <button
                            type="button"
                            disabled={confirmMutation.isPending}
                            onClick={() => confirmMutation.mutate(entry.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#24614B] hover:bg-[#1C4D3B] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            <span>Confirm</span>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#6B4F3A] whitespace-nowrap">
                      <div>prev: {shortHash(entry.prev_hash)}</div>
                      <div className="text-[#2B1B12] font-semibold">
                        hash: {shortHash(entry.hash)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
