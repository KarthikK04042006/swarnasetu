import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, PlusCircle } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import type { Karigar } from '../../types/contract';
import { gramsToMg } from '../../utils/format';

interface JewellerCreateOrderFormProps {
  karigars: Karigar[];
  onOrderCreated?: () => void;
}

export function JewellerCreateOrderForm({
  karigars,
  onOrderCreated,
}: JewellerCreateOrderFormProps) {
  const queryClient = useQueryClient();
  const [karigarId, setKarigarId] = useState('');
  const [customerLabel, setCustomerLabel] = useState('');
  const [item, setItem] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-24');
  const [issuedGrams, setIssuedGrams] = useState('25.000');
  const [createdMsg, setCreatedMsg] = useState<string | null>(null);

  const effectiveKarigarId = karigarId || karigars[0]?.id || '';

  const createMutation = useMutation({
    mutationFn: async () => {
      const order = await api.createOrder({
        karigar_id: effectiveKarigarId,
        customer_label: customerLabel.trim(),
        item: item.trim(),
        due_date: dueDate,
        issued_weight_mg: gramsToMg(issuedGrams),
      });
      await api.createLedgerEntry({
        order_id: order.id,
        karigar_id: order.karigar_id,
        type: 'ISSUE',
        gold_weight_mg: order.issued_weight_mg,
        purity: '22K',
        note: `Initial 22K gold issue for ${order.customer_label} (${order.item})`,
        created_by: 'jeweller',
      });
      return order;
    },
    onSuccess: (created) => {
      setCreatedMsg(
        `Order ${created.id} (${created.customer_label}) created and ${(created.issued_weight_mg / 1000).toFixed(3)} g ISSUE entry posted as Pending for karigar sign-off.`,
      );
      setCustomerLabel('');
      setItem('');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-risk'] });
      onOrderCreated?.();
    },
  });

  const weightMg = gramsToMg(issuedGrams);
  const canSubmit =
    Boolean(effectiveKarigarId) &&
    customerLabel.trim().length > 0 &&
    item.trim().length > 0 &&
    Boolean(dueDate) &&
    weightMg > 0 &&
    !createMutation.isPending;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) createMutation.mutate();
      }}
      className="bg-white rounded-2xl border border-[#E5DAC8] shadow-sm p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[#2B1B12]">
            Create Order &amp; Issue Gold
          </h2>
          <p className="text-xs text-[#6B4F3A]">
            Creates the order and posts an initial ISSUE entry awaiting karigar confirmation.
          </p>
        </div>
      </div>

      {createdMsg && (
        <div
          role="status"
          className="rounded-xl bg-[#E3F2EC] border border-[#24614B]/30 px-4 py-3 text-sm text-[#24614B] font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{createdMsg}</span>
        </div>
      )}

      {createMutation.error && (
        <div className="rounded-xl bg-[#F9E6E8] border border-[#7A1F28]/30 px-4 py-3 text-sm text-[#7A1F28] font-semibold">
          {(createMutation.error as Error).message}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-xs font-bold text-[#5B3E2B] mb-1">Karigar</label>
          <select
            value={effectiveKarigarId}
            onChange={(e) => setKarigarId(e.target.value)}
            className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm font-medium"
          >
            {karigars.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B3E2B] mb-1">
            Customer / Occasion
          </label>
          <input
            type="text"
            required
            value={customerLabel}
            onChange={(e) => setCustomerLabel(e.target.value)}
            placeholder="e.g. Rao Wedding"
            className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B3E2B] mb-1">Item</label>
          <input
            type="text"
            required
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="e.g. 22K Kemp Choker"
            className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B3E2B] mb-1">
            Issued Gold (grams)
          </label>
          <input
            type="number"
            step="0.001"
            min="0.001"
            required
            value={issuedGrams}
            onChange={(e) => setIssuedGrams(e.target.value)}
            className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm font-bold tabular-nums"
          />
          <p className="text-[11px] text-[#8C6D53] mt-0.5 tabular-nums">
            = {weightMg.toLocaleString('en-IN')} mg
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#5B3E2B] mb-1">Due Date</label>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-[#D6C6AE] bg-[#FAF7F2] px-3 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B1B12] hover:bg-[#3E291C] disabled:opacity-45 text-[#FBF4DF] font-bold text-sm border border-[#C99A2E]/40 transition-colors cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-[#D8AD46]" />
          <span>{createMutation.isPending ? 'Creating…' : 'Create Order & Issue Gold'}</span>
        </button>
      </div>
    </form>
  );
}
