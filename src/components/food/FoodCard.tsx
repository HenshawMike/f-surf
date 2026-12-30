import { Flag, MapPin, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getFeedImageUrl } from '../../lib/cloudinary';
import { formatPriceKobo, formatRecommendationSummary } from '../../lib/format';
import type { MenuItem, RatingVoteValue } from '../../types/domain';
import { AvailabilityBadge } from './AvailabilityBadge';
import { FoodImage } from './FoodImage';
import { FreshnessLabel } from './FreshnessLabel';

interface FoodCardProps {
  item: MenuItem;
  userVote?: RatingVoteValue | null;
  ratingSummaryOverride?: { positiveCount: number; negativeCount: number; totalCount: number };
  votePending?: boolean;
  onVote?: (item: MenuItem, vote: RatingVoteValue | null) => void;
  onReport?: (item: MenuItem) => void;
}

export function FoodCard({
  item,
  userVote = null,
  ratingSummaryOverride,
  votePending = false,
  onVote,
  onReport,
}: FoodCardProps) {
  const imageUrl = getFeedImageUrl(item);
  const summary = ratingSummaryOverride ?? item.ratingSummary;
  const ratingText = summary
    ? formatRecommendationSummary(summary.positiveCount, summary.totalCount)
    : 'Not enough ratings yet';

  return (
    <article className="brutal-card food-card" aria-label={`${item.name} at ${item.canteenNameSnapshot}`}>
      <div className="food-card-media-wrap">
        <Link to={`/food/${item.id}`} className="food-card-media-link" aria-label={`View details for ${item.name}`}>
          <FoodImage src={imageUrl} alt={item.name} />
        </Link>

        {/* Per-card action rail stays attached to this exact meal */}
        <div className="card-action-rail" role="group" aria-label={`Actions for ${item.name}`}>
          <button
            type="button"
            className="rail-btn"
            aria-label={`Recommend ${item.name}`}
            aria-pressed={userVote === 'up'}
            disabled={votePending}
            onClick={() => onVote?.(item, userVote === 'up' ? null : 'up')}
          >
            <ThumbsUp size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="rail-btn rail-btn-danger"
            aria-label={`Do not recommend ${item.name}`}
            aria-pressed={userVote === 'down'}
            disabled={votePending}
            onClick={() => onVote?.(item, userVote === 'down' ? null : 'down')}
          >
            <ThumbsDown size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="rail-btn"
            aria-label={`Report an issue with ${item.name}`}
            onClick={() => onReport?.(item)}
          >
            <Flag size={18} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="food-card-body">
        <div className="food-card-header">
          <Link to={`/food/${item.id}`} className="food-card-title">
            {item.name}
          </Link>
          <span className="food-card-price">{formatPriceKobo(item.priceKobo)}</span>
        </div>

        <div className="food-meta-row">
          <AvailabilityBadge availability={item.availability} />
          <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{ratingText}</span>
        </div>

        <div className="food-meta-row">
          <Link to={`/canteens/${item.canteenId}`} className="food-meta-link">
            <MapPin size={14} strokeWidth={2.5} aria-hidden="true" />
            {item.canteenNameSnapshot}
          </Link>
        </div>

        <FreshnessLabel lastConfirmedAt={item.lastConfirmedAt} />
      </div>
    </article>
  );
}
