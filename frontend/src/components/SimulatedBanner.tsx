import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FlaskConical, RotateCcw } from 'lucide-react';
import { api, getApiBase, isMockMode } from '../api/client';

interface SimulatedBannerProps {
  label?: string;
  compact?: boolean;
}

export function SimulatedBanner({
  label = 'Simulated demo data — Prototype only (no real gold or financial records)',
  compact = false,
}: SimulatedBannerProps) {
  const queryClient = useQueryClient();
  const mock = isMockMode();

  const seedMutation = useMutation({
    mutationFn: () => api.seedDemo(),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  return (
    <div
      role="status"
      className="bg-[#1D110A] text-[#FBF4DF] border-b border-[#C99A2E]/40 px-3 py-1.5 text-xs sm:text-sm"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FlaskConical className="w-4 h-4 text-[#D8AD46] shrink-0" />
          <span className="font-medium truncate">{label}</span>
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#3E291C] text-[#F2DFAC] border border-[#C99A2E]/30">
            {mock ? 'In-Memory Mock API' : `API: ${getApiBase()}`}
          </span>
        </div>

        {!compact && (
          <button
            type="button"
            onClick={() => seedMutation.mutate()}
            disabled={seedMutation.isPending}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#3E291C] hover:bg-[#5B3E2B] text-[#F2DFAC] border border-[#C99A2E]/30 transition-colors cursor-pointer disabled:opacity-50"
            title="Reset demo state via POST /demo/seed"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${seedMutation.isPending ? 'animate-spin' : ''}`} />
            <span>{seedMutation.isPending ? 'Resetting…' : 'Reset Demo'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
