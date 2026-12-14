import { Gem, Mic, ShieldCheck, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SimulatedBanner } from '../components/SimulatedBanner';

export function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <SimulatedBanner />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-3xl w-full">
          <div className="bg-[#2B1B12] text-[#FAF7F2] rounded-2xl p-8 sm:p-10 shadow-xl border border-[#C99A2E]/35">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-[#C99A2E] text-[#1D110A] flex items-center justify-center shadow-md">
                <Gem className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  SwarnaSetu
                </h1>
                <p className="text-sm text-[#F2DFAC]">
                  A neutral, voice-first trust ledger for gold job-work
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#E5DAC8] leading-relaxed mb-8">
              Every gold issue, finished piece return, wastage figure, and payment is recorded
              once to the milligram in a dual-confirmed, hash-chained ledger. Choose a workspace
              to explore the prototype:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                to="/karigar"
                className="group rounded-xl p-5 bg-[#3E291C] hover:bg-[#4D3424] border border-[#C99A2E]/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-xl bg-[#24614B] text-white flex items-center justify-center">
                    <Mic className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#2B1B12] text-[#F2DFAC]">
                    Mobile-First
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white group-hover:text-[#D8AD46] transition-colors">
                    Karigar App (/karigar)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#E5DAC8] mt-1">
                    Kannada, Hindi &amp; English voice logging, readback confirm, pending approvals,
                    and portable trust record with consent toggle.
                  </p>
                </div>
              </Link>

              <Link
                to="/jeweller"
                className="group rounded-xl p-5 bg-[#3E291C] hover:bg-[#4D3424] border border-[#C99A2E]/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-xl bg-[#C99A2E] text-[#1D110A] flex items-center justify-center">
                    <Store className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#2B1B12] text-[#F2DFAC]">
                    Desktop Desk
                  </span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white group-hover:text-[#D8AD46] transition-colors">
                    Jeweller Dashboard (/jeweller)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#E5DAC8] mt-1">
                    Delivery-risk warnings, statistical wastage signals, hash-chain verification,
                    and AI-assisted dispute reconciliation.
                  </p>
                </div>
              </Link>
            </div>

            <div className="mt-6 pt-5 border-t border-[#C99A2E]/25 flex flex-wrap items-center justify-between gap-2 text-xs text-[#D6C6AE]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#D8AD46]" />
                Dual-confirmed • Append-only • Consent-gated credit sharing
              </span>
              <span>Tech4Bharat GAVS Hackathon • Jeweltech 2.2</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
