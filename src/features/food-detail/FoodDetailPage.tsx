import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, MapPin, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AvailabilityBadge } from '../../components/food/AvailabilityBadge';
import { FoodImage } from '../../components/food/FoodImage';
import { FreshnessLabel } from '../../components/food/FreshnessLabel';
import { TopBar } from '../../components/ui/TopBar';
import { getDetailImageUrl } from '../../lib/cloudinary';
import { formatPriceKobo, formatRecommendationSummary } from '../../lib/format';
import { getMenuItemById } from '../../services/menu.service';

export function FoodDetailPage() {
  const { itemId = '' } = useParams();

  const itemQuery = useQuery({
    queryKey: ['menuItems', 'detail', itemId],
    queryFn: () => getMenuItemById(itemId),
    enabled: Boolean(itemId),
  });

  const item = itemQuery.data;

  return (
    <div className="page-shell">
      <TopBar />

      <main className="feed-main">
        <div>
          <Link to="/feed" className="btn btn-secondary" style={{ minHeight: 38, padding: '0 12px', fontSize: '0.85rem' }}>
            <ArrowLeft size={15} strokeWidth={2.5} aria-hidden="true" />
            Back to feed
          </Link>
        </div>

        {itemQuery.isLoading ? (
          <div className="brutal-card auth-card">Loading meal details...</div>
        ) : itemQuery.isError ? (
          <div className="brutal-card auth-card">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>Could not load this meal.</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => void itemQuery.refetch()}>
              <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : !item ? (
          <div className="brutal-card auth-card">
            <h1 style={{ fontSize: '1.4rem' }}>Meal not found</h1>
            <p className="muted">This listing may have been archived or removed.</p>
          </div>
        ) : (
          <article className="brutal-card" style={{ overflow: 'hidden' }}>
            <div style={{ aspectRatio: '4 / 3', borderBottom: 'var(--border-width-thick) solid var(--color-noir)' }}>
              <FoodImage src={getDetailImageUrl(item)} alt={item.name} loading="eager" />
            </div>

            <div className="food-card-body" style={{ gap: 12, padding: 20 }}>
              <div className="food-card-header">
                <h1 style={{ fontSize: '1.6rem' }}>{item.name}</h1>
                <span className="food-card-price" style={{ fontSize: '1.5rem' }}>
                  {formatPriceKobo(item.priceKobo)}
                </span>
              </div>

              <div className="food-meta-row">
                <AvailabilityBadge availability={item.availability} />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                  {item.ratingSummary
                    ? formatRecommendationSummary(item.ratingSummary.positiveCount, item.ratingSummary.totalCount)
                    : 'Not enough ratings yet'}
                </span>
              </div>

              {item.description ? <p style={{ fontSize: '0.96rem' }}>{item.description}</p> : null}

              <div className="food-meta-row">
                <Link to={`/canteens/${item.canteenId}`} className="food-meta-link">
                  <MapPin size={16} strokeWidth={2.5} aria-hidden="true" />
                  {item.canteenNameSnapshot}
                </Link>
              </div>

              <FreshnessLabel lastConfirmedAt={item.lastConfirmedAt} />

              <div className="alert alert-info" role="note">
                <span>
                  Availability is provided by canteen staff and is not a live stock guarantee. Rating and reporting
                  controls launch in Phase 4.
                </span>
              </div>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
