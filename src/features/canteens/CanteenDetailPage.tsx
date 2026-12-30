import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, MapPin, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { FoodCard } from '../../components/food/FoodCard';
import { TopBar } from '../../components/ui/TopBar';
import { getCanteenById } from '../../services/canteen.service';
import { fetchPublishedMenuPage } from '../../services/menu.service';

export function CanteenDetailPage() {
  const { canteenId = '' } = useParams();

  const canteenQuery = useQuery({
    queryKey: ['canteens', 'detail', canteenId],
    queryFn: () => getCanteenById(canteenId),
    enabled: Boolean(canteenId),
  });

  const menuQuery = useQuery({
    queryKey: ['menuItems', 'canteen', canteenId],
    queryFn: () => fetchPublishedMenuPage({ canteenId, includeSoldOut: true }),
    enabled: Boolean(canteenId),
  });

  const canteen = canteenQuery.data;
  const items = menuQuery.data?.items ?? [];

  return (
    <div className="page-shell">
      <TopBar />

      <main className="feed-main">
        <div>
          <Link to="/canteens" className="btn btn-secondary" style={{ minHeight: 38, padding: '0 12px', fontSize: '0.85rem' }}>
            <ArrowLeft size={15} strokeWidth={2.5} aria-hidden="true" />
            All canteens
          </Link>
        </div>

        {canteenQuery.isLoading ? (
          <div className="brutal-card auth-card">Loading canteen...</div>
        ) : canteenQuery.isError ? (
          <div className="brutal-card auth-card">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>Could not load canteen details.</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => void canteenQuery.refetch()}>
              <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : !canteen ? (
          <div className="brutal-card auth-card">
            <h1 style={{ fontSize: '1.4rem' }}>Canteen not found</h1>
          </div>
        ) : (
          <>
            <section className="brutal-card auth-card">
              <div className="row-between">
                <h1 style={{ fontSize: '1.6rem' }}>{canteen.name}</h1>
                <span className="chip chip-lime">{canteen.status.replace('_', ' ')}</span>
              </div>
              <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} strokeWidth={2.5} aria-hidden="true" />
                {canteen.locationText}
              </p>
              {canteen.description ? <p>{canteen.description}</p> : null}
            </section>

            <h2 style={{ fontSize: '1.2rem' }}>Published menu</h2>

            {menuQuery.isLoading ? (
              <div className="brutal-card auth-card">Loading menu...</div>
            ) : items.length === 0 ? (
              <div className="brutal-card auth-card">
                <p className="muted">No published meals listed for this canteen yet.</p>
              </div>
            ) : (
              <div className="feed-list">
                {items.map((item) => (
                  <FoodCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
