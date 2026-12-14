import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingBlock({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-[#E5DAC8] bg-white/70">
      <Loader2 className="w-7 h-7 text-[#C99A2E] animate-spin mb-2" />
      <p className="text-sm font-medium text-[#5B3E2B]">{message}</p>
    </div>
  );
}

export function ErrorBlock({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Retry',
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center py-8 px-5 text-center rounded-xl border border-[#7A1F28]/30 bg-[#F9E6E8]/70"
    >
      <AlertTriangle className="w-7 h-7 text-[#7A1F28] mb-2" />
      <p className="font-semibold text-[#7A1F28]">{title}</p>
      <p className="text-sm text-[#5B3E2B] mt-1 max-w-md">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#7A1F28] text-white hover:bg-[#5E161E] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}

export function EmptyBlock({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center rounded-xl border border-dashed border-[#D6C6AE] bg-[#FAF7F2]">
      <Inbox className="w-7 h-7 text-[#8C6D53] mb-2" />
      <p className="text-sm font-semibold text-[#3E291C]">{title}</p>
      {subtitle && <p className="text-xs text-[#6B4F3A] mt-1 max-w-sm">{subtitle}</p>}
    </div>
  );
}
