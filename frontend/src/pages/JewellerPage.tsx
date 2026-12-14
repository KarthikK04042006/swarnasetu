import { useQueries, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BellRing,
  ClipboardList,
  Gem,
  MessageSquareWarning,
  Mic,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { SimulatedBanner } from '../components/SimulatedBanner';
import { ErrorBlock, LoadingBlock } from '../components/StateFeedback';
import { JewellerCreateOrderForm } from '../components/jeweller/JewellerCreateOrderForm';
import { JewellerDisputeSection } from '../components/jeweller/JewellerDisputeSection';
import { JewellerLedgerSection } from '../components/jeweller/JewellerLedgerSection';
import { JewellerOrdersSection } from '../components/jeweller/JewellerOrdersSection';
import { JewellerWastageSection } from '../components/jeweller/JewellerWastageSection';
import type {
  DeliveryRiskResponse,
  TrustRecordResponse,
  WastageAgentResponse,
} from '../types/contract';

export function JewellerPage() {
  const disputeSectionRef = useRef<HTMLDivElement | null>(null);
  const [selectedDisputeOrderId, setSelectedDisputeOrderId] = useState<string>('');

  const karigarsQuery = useQuery({
    queryKey: ['karigars'],
    queryFn: () => api.getKarigars(),
  });

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.getOrders(),
  });

  const ledgerQuery = useQuery({
    queryKey: ['ledger'],
    queryFn: () => api.getLedger(),
  });

  const karigars = karigarsQuery.data ?? [];
  const orders = ordersQuery.data ?? [];
  const ledger = ledgerQuery.data ?? [];

  const deliveryRiskQueries = useQueries({
    queries: orders.map((order) => ({
      queryKey: ['delivery-risk', order.id],
      queryFn: () => api.getDeliveryRisk(order.id),
      enabled: orders.length > 0,
    })),
  });

  const wastageQueries = useQueries({
    queries: karigars.map((karigar) => ({
      queryKey: ['wastage-agent', karigar.id],
      queryFn: () => api.getWastageAgent(karigar.id),
      enabled: karigars.length > 0,
    })),
  });

  const trustQueries = useQueries({
    queries: karigars.map((karigar) => ({
      queryKey: ['trust-record', karigar.id],
      queryFn: () => api.getTrustRecord(karigar.id),
      enabled: karigars.length > 0,
    })),
  });

  const riskByOrderId: Record<string, DeliveryRiskResponse | undefined> = {};
  orders.forEach((order, idx) => {
    riskByOrderId[order.id] = deliveryRiskQueries[idx]?.data;
  });

  const wastageByKarigarId: Record<string, WastageAgentResponse | undefined> = {};
  karigars.forEach((karigar, idx) => {
    wastageByKarigarId[karigar.id] = wastageQueries[idx]?.data;
  });

  const trustByKarigarId: Record<string, TrustRecordResponse | undefined> = {};
  karigars.forEach((karigar, idx) => {
    trustByKarigarId[karigar.id] = trustQueries[idx]?.data;
  });

  const openOrdersCount = orders.filter((o) => o.status !== 'DELIVERED').length;
  const highRiskCount = Object.values(riskByOrderId).filter(
    (r) => r?.level === 'HIGH',
  ).length;
  const flaggedKarigarsCount = Object.values(wastageByKarigarId).filter(
    (w) => w?.flagged,
  ).length;
  const pendingConfirmationsCount = ledger.filter((e) => e.status === 'PENDING').length;

  const isLoading =
    karigarsQuery.isLoading || ordersQuery.isLoading || ledgerQuery.isLoading;
  const primaryError =
    (karigarsQuery.error as Error | null) ||
    (ordersQuery.error as Error | null) ||
    (ledgerQuery.error as Error | null);

  function handleJumpToDispute(orderId: string) {
    setSelectedDisputeOrderId(orderId);
    disputeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <SimulatedBanner />

      <header className="bg-[#2B1B12] text-white border-b border-[#C99A2E]/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#C99A2E] text-[#1D110A] flex items-center justify-center shadow">
                <Gem className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                  SwarnaSetu Jeweller Desk
                </h1>
                <p className="text-xs text-[#F2DFAC]">
                  Sri Lakshmi Jewellers, Avenue Road • Shared Job-Work Control
                </p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/karigar"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#24614B] hover:bg-[#1C4D3B] text-white text-sm font-bold transition-colors"
            >
              <Mic className="w-4 h-4" />
              <span>Open Karigar Mobile View</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {isLoading ? (
          <LoadingBlock message="Loading jeweller dashboard…" />
        ) : primaryError ? (
          <ErrorBlock
            title="Could not load dashboard"
            message={primaryError.message}
            onRetry={() => {
              karigarsQuery.refetch();
              ordersQuery.refetch();
              ledgerQuery.refetch();
            }}
          />
        ) : (
          <>
            <section
              aria-label="Summary metrics"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <div className="rounded-2xl bg-white border border-[#E5DAC8] p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B4F3A]">
                    Open Orders
                  </p>
                  <p className="text-3xl font-bold text-[#2B1B12] tabular-nums mt-1">
                    {openOrdersCount}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#FBF4DF] text-[#7A5912] flex items-center justify-center">
                  <ClipboardList className="w-6 h-6" />
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#7A1F28]/30 p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7A1F28]">
                    HIGH-Risk Orders
                  </p>
                  <p className="text-3xl font-bold text-[#7A1F28] tabular-nums mt-1">
                    {highRiskCount}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#F9E6E8] text-[#7A1F28] flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#B36217]/30 p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9A5211]">
                    Flagged Karigars (Signals)
                  </p>
                  <p className="text-3xl font-bold text-[#9A5211] tabular-nums mt-1">
                    {flaggedKarigarsCount}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#FCEFD8] text-[#9A5211] flex items-center justify-center">
                  <MessageSquareWarning className="w-6 h-6" />
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#E5DAC8] p-4 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6B4F3A]">
                    Pending Confirmations
                  </p>
                  <p className="text-3xl font-bold text-[#2B1B12] tabular-nums mt-1">
                    {pendingConfirmationsCount}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#F3ECE1] text-[#3E291C] flex items-center justify-center">
                  <BellRing className="w-6 h-6" />
                </div>
              </div>
            </section>

            <JewellerCreateOrderForm karigars={karigars} />

            <JewellerOrdersSection
              orders={orders}
              karigars={karigars}
              riskByOrderId={riskByOrderId}
              ledger={ledger}
              onJumpToDispute={handleJumpToDispute}
            />

            <JewellerWastageSection
              karigars={karigars}
              wastageByKarigarId={wastageByKarigarId}
              trustByKarigarId={trustByKarigarId}
            />

            <JewellerLedgerSection
              entries={ledger}
              orders={orders}
              karigars={karigars}
            />

            <div ref={disputeSectionRef}>
              <JewellerDisputeSection
                orders={orders}
                karigars={karigars}
                ledger={ledger}
                selectedOrderId={selectedDisputeOrderId}
                onSelectOrderId={setSelectedDisputeOrderId}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
