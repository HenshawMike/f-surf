import { Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BrandMarkProps {
  to?: string;
}

export function BrandMark({ to = '/' }: BrandMarkProps) {
  return (
    <Link to={to} className="brand-mark" aria-label="f-surf home">
      <span className="brand-dot" aria-hidden="true">
        <Utensils size={16} strokeWidth={2.5} />
      </span>
      <span>f-surf</span>
    </Link>
  );
}
