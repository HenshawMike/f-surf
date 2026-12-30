import type { Timestamp } from 'firebase/firestore';

export const STALE_THRESHOLD_MS = 3 * 60 * 60 * 1000; // 3 hours (provisional policy)

const ngnFormatter = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
});

export function formatPriceKobo(priceKobo: number): string {
  const naira = Math.round(priceKobo) / 100;
  return ngnFormatter.format(naira);
}

export function normalizeSearchTerm(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function toDate(value?: Timestamp | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  return null;
}

export function formatRelativeTime(value?: Timestamp | Date | null, nowMs: number = Date.now()): string {
  const date = toDate(value);
  if (!date) return 'Confirmation time unavailable';

  const diffMs = Math.max(0, nowMs - date.getTime());
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Confirmed just now';
  if (minutes < 60) return `Confirmed ${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Confirmed ${hours} hr ago`;

  const days = Math.floor(hours / 24);
  return `Confirmed ${days} day${days === 1 ? '' : 's'} ago`;
}

export function isListingStale(value?: Timestamp | Date | null, nowMs: number = Date.now()): boolean {
  const date = toDate(value);
  if (!date) return true;
  return nowMs - date.getTime() >= STALE_THRESHOLD_MS;
}

export function formatRecommendationSummary(positiveCount: number, totalCount: number, minVotes = 5): string {
  if (totalCount < minVotes) {
    return 'Not enough ratings yet';
  }
  const pct = Math.round((positiveCount / totalCount) * 100);
  return `${pct}% would recommend · ${totalCount} vote${totalCount === 1 ? '' : 's'}`;
}
