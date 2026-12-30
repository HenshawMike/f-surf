import { AlertTriangle, Clock3 } from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import { formatRelativeTime, isListingStale } from '../../lib/format';

interface FreshnessLabelProps {
  lastConfirmedAt?: Timestamp;
}

export function FreshnessLabel({ lastConfirmedAt }: FreshnessLabelProps) {
  const stale = isListingStale(lastConfirmedAt);
  const label = formatRelativeTime(lastConfirmedAt);

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontSize: '0.84rem',
        color: stale ? 'var(--color-chilli)' : 'var(--color-muted-text)',
        fontWeight: stale ? 700 : 500,
      }}
    >
      {stale ? (
        <AlertTriangle size={14} strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <Clock3 size={14} strokeWidth={2.5} aria-hidden="true" />
      )}
      <span>{stale ? `${label} · Check with canteen` : label}</span>
    </span>
  );
}
