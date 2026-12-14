export function formatGrams(mg: number): string {
  const grams = mg / 1000;
  return `${grams.toFixed(3)} g`;
}

export function formatGramsShort(mg: number): string {
  const grams = mg / 1000;
  return `${Number(grams.toFixed(2))} g`;
}

export function formatMgWithGrams(mg: number): string {
  return `${formatGrams(mg)} (${mg.toLocaleString('en-IN')} mg)`;
}

export function gramsToMg(gramsInput: string | number): number {
  const numeric = typeof gramsInput === 'number' ? gramsInput : Number.parseFloat(gramsInput);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }
  return Math.round(numeric * 1000);
}

export function formatInr(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function shortHash(hash: string): string {
  if (hash.length <= 12) return hash;
  return `${hash.slice(0, 6)}…${hash.slice(-4)}`;
}
