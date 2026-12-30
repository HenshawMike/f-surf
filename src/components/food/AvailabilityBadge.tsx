import { CheckCircle2, CircleAlert, XCircle } from 'lucide-react';
import type { MenuItem } from '../../types/domain';

interface AvailabilityBadgeProps {
  availability: MenuItem['availability'];
}

export function AvailabilityBadge({ availability }: AvailabilityBadgeProps) {
  if (availability === 'available') {
    return (
      <span className="chip chip-lime">
        <CheckCircle2 size={12} strokeWidth={2.5} aria-hidden="true" />
        Available
      </span>
    );
  }

  if (availability === 'sold_out') {
    return (
      <span className="chip chip-chilli">
        <XCircle size={12} strokeWidth={2.5} aria-hidden="true" />
        Sold out
      </span>
    );
  }

  return (
    <span className="chip chip-sage">
      <CircleAlert size={12} strokeWidth={2.5} aria-hidden="true" />
      Temporarily unavailable
    </span>
  );
}
