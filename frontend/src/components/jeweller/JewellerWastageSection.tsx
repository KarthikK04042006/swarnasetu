import { Activity, CheckCircle2, MessageSquareWarning } from 'lucide-react';
import type { Karigar, TrustRecordResponse, WastageAgentResponse } from '../../types/contract';
import { EmptyBlock } from '../StateFeedback';

interface JewellerWastageSectionProps {
  karigars: Karigar[];
  wastageByKarigarId: Record<string, WastageAgentResponse | undefined>;
  trustByKarigarId: Record<string, TrustRecordResponse | undefined>;
}

export function JewellerWastageSection({
  karigars,
  wastageByKarigarId,
  trustByKarigarId,
}: JewellerWastageSectionProps) {
  if (karigars.length === 0) {
    return <EmptyBlock title="No karigars registered" />;
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E5DAC8] shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E5DAC8] flex flex-wrap items-center justify-between gap-2 bg-[#FAF7F2]">
        <div>
          <h2 className="text-lg font-bold text-[#2B1B12]">
            Karigars &amp; Wastage Signal Panel
          </h2>
          <p className="text-xs text-[#6B4F3A]">
            Signals are shared neutrally with both parties as topics to review together — never
            accusations.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B3E2B]">
          <Activity className="w-4 h-4 text-[#C99A2E]" />
          Statistical AI vs Static Rule Baseline
        </span>
      </div>

      <div className="divide-y divide-[#EFE7DA]">
        {karigars.map((karigar) => {
          const wastage = wastageByKarigarId[karigar.id];
          const trust = trustByKarigarId[karigar.id];

          return (
            <div key={karigar.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-bold text-[#2B1B12]">{karigar.name}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-[#F3ECE1] text-[#5B3E2B] font-semibold uppercase">
                      {karigar.language}
                    </span>
                    <span className="text-xs text-[#8C6D53]">{karigar.phone_masked}</span>
                  </div>
                  {trust && (
                    <p className="text-xs text-[#6B4F3A] mt-1">
                      {trust.orders_delivered} delivered •{' '}
                      {Math.round(trust.on_time_rate * 100)}% on-time •{' '}
                      {trust.share_consent ? 'Trust record sharing ON' : 'Trust record private'}
                    </p>
                  )}
                </div>

                {wastage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                        wastage.flagged
                          ? 'bg-[#FCEFD8] text-[#9A5211] border-[#B36217]/35'
                          : 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/25'
                      }`}
                    >
                      {wastage.flagged ? (
                        <MessageSquareWarning className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        AI Statistical:{' '}
                        {wastage.flagged ? 'Signal to Discuss' : 'Within Baseline'}
                      </span>
                    </span>

                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        wastage.rule_baseline_flagged
                          ? 'bg-[#FCEFD8] text-[#9A5211] border-[#B36217]/35'
                          : 'bg-[#FAF7F2] text-[#6B4F3A] border-[#D6C6AE]'
                      }`}
                    >
                      Rule Baseline (5%):{' '}
                      {wastage.rule_baseline_flagged ? 'Triggered' : 'Not Triggered'}
                    </span>
                  </div>
                )}
              </div>

              {wastage ? (
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DAC8] p-4 space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#6B4F3A] font-semibold">
                        Personal Baseline
                      </p>
                      <p className="text-lg font-bold text-[#2B1B12] tabular-nums">
                        {wastage.baseline_pct.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#6B4F3A] font-semibold">
                        Current Batch
                      </p>
                      <p
                        className={`text-lg font-bold tabular-nums ${
                          wastage.flagged ? 'text-[#9A5211]' : 'text-[#24614B]'
                        }`}
                      >
                        {wastage.current_pct.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#6B4F3A] font-semibold">
                        Z-Score
                      </p>
                      <p className="text-lg font-bold text-[#2B1B12] tabular-nums">
                        {wastage.z_score >= 0 ? `+${wastage.z_score.toFixed(2)}` : wastage.z_score.toFixed(2)}σ
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#6B4F3A] font-semibold">
                        Confidence
                      </p>
                      <p className="text-lg font-bold text-[#2B1B12] tabular-nums">
                        {Math.round(wastage.confidence * 100)}%
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#3E291C] leading-relaxed">
                    {wastage.explanation}
                  </p>
                  <p className="text-[11px] text-[#8C6D53]">Method: {wastage.method}</p>
                </div>
              ) : (
                <p className="text-xs text-[#8C6D53]">Loading wastage analysis…</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
