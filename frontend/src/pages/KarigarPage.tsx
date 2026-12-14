import { useQuery } from '@tanstack/react-query';
import { BellRing, ClipboardList, Gem, Mic, Store, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SimulatedBanner } from '../components/SimulatedBanner';
import { ErrorBlock, LoadingBlock } from '../components/StateFeedback';
import { KarigarAccountTab } from '../components/karigar/KarigarAccountTab';
import { KarigarOrdersTab } from '../components/karigar/KarigarOrdersTab';
import { KarigarPendingTab } from '../components/karigar/KarigarPendingTab';
import { KarigarVoiceTab } from '../components/karigar/KarigarVoiceTab';
import { api } from '../api/client';
import { TRANSLATIONS } from '../i18n/translations';
import type { LanguageCode } from '../types/contract';

type KarigarTab = 'orders' | 'voice' | 'pending' | 'account';

const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
];

export function KarigarPage() {
  const [activeTab, setActiveTab] = useState<KarigarTab>('orders');
  const [selectedKarigarId, setSelectedKarigarId] = useState<string>('kar_ramesh');
  const [language, setLanguage] = useState<LanguageCode>('kn');

  const t = TRANSLATIONS[language];

  const karigarsQuery = useQuery({
    queryKey: ['karigars'],
    queryFn: () => api.getKarigars(),
  });

  const activeKarigar =
    karigarsQuery.data?.find((k) => k.id === selectedKarigarId) ?? karigarsQuery.data?.[0];
  const karigarId = activeKarigar?.id ?? selectedKarigarId;

  const ordersQuery = useQuery({
    queryKey: ['orders', karigarId],
    queryFn: () => api.getOrders(karigarId),
    enabled: Boolean(karigarId),
  });

  const ledgerQuery = useQuery({
    queryKey: ['ledger', karigarId],
    queryFn: () => api.getLedger({ karigar_id: karigarId }),
    enabled: Boolean(karigarId),
  });

  const pendingCount = (ledgerQuery.data ?? []).filter(
    (e) => e.status === 'PENDING' && !e.confirmed_by_karigar,
  ).length;

  function handleSelectKarigar(nextId: string) {
    setSelectedKarigarId(nextId);
    const found = karigarsQuery.data?.find((k) => k.id === nextId);
    if (found) {
      setLanguage(found.language);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#EDE4D5]">
      <SimulatedBanner label={t.simBanner} compact />

      <div className="flex-1 flex justify-center sm:py-4">
        <div className="w-full max-w-md bg-[#FAF7F2] sm:rounded-3xl sm:border sm:border-[#D6C6AE] sm:shadow-2xl flex flex-col min-h-[calc(100vh-36px)] sm:min-h-[820px] overflow-hidden">
          <header className="bg-[#2B1B12] text-white px-4 pt-4 pb-3 space-y-3 border-b border-[#C99A2E]/35">
            <div className="flex items-center justify-between gap-2">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-[#C99A2E] text-[#1D110A] flex items-center justify-center">
                  <Gem className="w-5 h-5" />
                </div>
                <span className="font-display text-lg font-bold text-white">{t.appName}</span>
              </Link>

              <Link
                to="/jeweller"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3E291C] hover:bg-[#5B3E2B] text-xs font-semibold text-[#F2DFAC] border border-[#C99A2E]/35"
              >
                <Store className="w-3.5 h-3.5" />
                <span>{t.switchToJeweller}</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex-1 min-w-[150px]">
                <label htmlFor="karigar-picker" className="sr-only">
                  {t.karigarSelectorLabel}
                </label>
                <select
                  id="karigar-picker"
                  value={karigarId}
                  onChange={(e) => handleSelectKarigar(e.target.value)}
                  className="w-full rounded-xl bg-[#3E291C] border border-[#C99A2E]/35 px-3 py-2 text-sm font-semibold text-[#FBF4DF]"
                >
                  {(karigarsQuery.data ?? []).map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name} ({k.phone_masked})
                    </option>
                  ))}
                </select>
              </div>

              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex rounded-xl bg-[#1D110A] p-1 border border-[#C99A2E]/30"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLanguage(opt.code)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      language === opt.code
                        ? 'bg-[#C99A2E] text-[#1D110A]'
                        : 'text-[#F2DFAC] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
            {karigarsQuery.isLoading ? (
              <LoadingBlock message={t.loading} />
            ) : karigarsQuery.error ? (
              <ErrorBlock
                title={t.errorTitle}
                message={(karigarsQuery.error as Error).message}
                onRetry={() => karigarsQuery.refetch()}
                retryLabel={t.retryBtn}
              />
            ) : (
              <>
                {activeTab === 'orders' && (
                  <KarigarOrdersTab
                    t={t}
                    orders={ordersQuery.data ?? []}
                    isLoading={ordersQuery.isLoading}
                    error={ordersQuery.error as Error | null}
                    onRetry={() => ordersQuery.refetch()}
                    onGoToVoice={() => setActiveTab('voice')}
                  />
                )}

                {activeTab === 'voice' && (
                  <KarigarVoiceTab
                    t={t}
                    language={language}
                    karigarId={karigarId}
                    orders={ordersQuery.data ?? []}
                  />
                )}

                {activeTab === 'pending' && (
                  <KarigarPendingTab
                    t={t}
                    entries={ledgerQuery.data ?? []}
                    orders={ordersQuery.data ?? []}
                    isLoading={ledgerQuery.isLoading}
                    error={ledgerQuery.error as Error | null}
                    onRetry={() => ledgerQuery.refetch()}
                  />
                )}

                {activeTab === 'account' && (
                  <KarigarAccountTab
                    t={t}
                    karigarId={karigarId}
                    entries={ledgerQuery.data ?? []}
                    orders={ordersQuery.data ?? []}
                    ledgerLoading={ledgerQuery.isLoading}
                    ledgerError={ledgerQuery.error as Error | null}
                    onRetryLedger={() => ledgerQuery.refetch()}
                  />
                )}
              </>
            )}
          </main>

          <nav
            aria-label="Karigar navigation"
            className="sticky bottom-0 bg-[#2B1B12] border-t border-[#C99A2E]/40 px-2 py-2 grid grid-cols-4 gap-1"
          >
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#C99A2E] text-[#1D110A]'
                  : 'text-[#F2DFAC] hover:bg-[#3E291C]'
              }`}
            >
              <ClipboardList className="w-6 h-6" />
              <span className="text-[11px] font-bold mt-1">{t.navOrders}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('voice')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'voice'
                  ? 'bg-[#C99A2E] text-[#1D110A]'
                  : 'text-[#F2DFAC] hover:bg-[#3E291C]'
              }`}
            >
              <Mic className="w-6 h-6" />
              <span className="text-[11px] font-bold mt-1">{t.navVoice}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'pending'
                  ? 'bg-[#C99A2E] text-[#1D110A]'
                  : 'text-[#F2DFAC] hover:bg-[#3E291C]'
              }`}
            >
              <BellRing className="w-6 h-6" />
              {pendingCount > 0 && (
                <span className="absolute top-1.5 right-4 min-w-[20px] h-5 px-1 rounded-full bg-[#7A1F28] text-white text-[11px] font-bold flex items-center justify-center border border-[#FAF7F2]">
                  {pendingCount}
                </span>
              )}
              <span className="text-[11px] font-bold mt-1">{t.navPending}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('account')}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'account'
                  ? 'bg-[#C99A2E] text-[#1D110A]'
                  : 'text-[#F2DFAC] hover:bg-[#3E291C]'
              }`}
            >
              <UserCheck className="w-6 h-6" />
              <span className="text-[11px] font-bold mt-1">{t.navAccount}</span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
