import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface FoodImageProps {
  src: string | null;
  alt: string;
  loading?: 'lazy' | 'eager';
}

export function FoodImage({ src, alt, loading = 'lazy' }: FoodImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="food-image-placeholder" role="img" aria-label={`No photo available for ${alt}`}>
        <UtensilsCrossed size={28} strokeWidth={2.5} aria-hidden="true" />
        <span>No photo yet</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      className="food-image"
      onError={() => setFailed(true)}
    />
  );
}
