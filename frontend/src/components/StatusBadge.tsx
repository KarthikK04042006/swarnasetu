import type {
  DeliveryRiskLevel,
  LedgerEntryStatus,
  LedgerEntryType,
  OrderStatus,
} from '../types/contract';

export function LedgerStatusBadge({
  status,
  label,
}: {
  status: LedgerEntryStatus;
  label?: string;
}) {
  const styles: Record<LedgerEntryStatus, string> = {
    CONFIRMED: 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/25',
    PENDING: 'bg-[#FCEFD8] text-[#9A5211] border-[#B36217]/25',
    DISPUTED: 'bg-[#F9E6E8] text-[#7A1F28] border-[#7A1F28]/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      {label ?? status}
    </span>
  );
}

export function OrderStatusBadge({
  status,
  label,
}: {
  status: OrderStatus;
  label?: string;
}) {
  const styles: Record<OrderStatus, string> = {
    OPEN: 'bg-[#FBF4DF] text-[#7A5912] border-[#C99A2E]/40',
    DELIVERED: 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/25',
    LATE: 'bg-[#F9E6E8] text-[#7A1F28] border-[#7A1F28]/30',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      {label ?? status}
    </span>
  );
}

export function RiskLevelBadge({ level }: { level: DeliveryRiskLevel }) {
  const styles: Record<DeliveryRiskLevel, string> = {
    LOW: 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/25',
    MEDIUM: 'bg-[#FCEFD8] text-[#9A5211] border-[#B36217]/30',
    HIGH: 'bg-[#7A1F28] text-white border-[#7A1F28]',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide border ${styles[level]}`}
    >
      {level} RISK
    </span>
  );
}

export function EntryTypeBadge({
  type,
  label,
}: {
  type: LedgerEntryType;
  label?: string;
}) {
  const styles: Record<LedgerEntryType, string> = {
    ISSUE: 'bg-[#F3ECE1] text-[#3E291C] border-[#C99A2E]/35',
    RETURN: 'bg-[#E3F2EC] text-[#24614B] border-[#24614B]/25',
    SCRAP: 'bg-[#FBF4DF] text-[#8B6414] border-[#C99A2E]/35',
    PAYMENT: 'bg-[#EFEAF6] text-[#4C327A] border-[#4C327A]/20',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${styles[type]}`}
    >
      {label ?? type}
    </span>
  );
}
