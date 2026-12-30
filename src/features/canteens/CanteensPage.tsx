import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, MapPin, RefreshCw, Store } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '../../components/ui/TopBar';
import { fetchActiveCanteens } from '../../services/canteen.service';

export function CanteensPage() {
  const canteensQuery = useQuery({
    queryKey: ['canteens', 'active'],
    queryFn: fetchActiveCanteens,
    staleTime: 5 * 60_000,
  });

  const canteens = canteensQuery.data ?? [];

  return (
    <div className="page-shell">
      <TopBar />

      <main className="feed-main">
        <div className="row-between">
          <Link to="/feed" className="btn btn-secondary" style={{ minHeight: 38, padding: '0 12px', fontSize: '0.85rem' }}>
            <ArrowLeft size={15} strokeWidth={2.5} aria-hidden="true" />
            Feed
          </Link>
          <span className="chip chip-dark">AJU Canteens</span>
        </div>

        <h1 style={{ fontSize: '1.6rem' }}>Campus canteens</h1>

        {canteensQuery.isLoading ? (
          <div className="brutal-card auth-card">Loading canteens...</div>
        ) : canteensQuery.isError ? (
          <div className="brutal-card auth-card">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>Could not load canteens.</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => void canteensQuery.refetch()}>
              <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : canteens.length === 0 ? (
          <section className="brutal-card auth-card" style={{ alignItems: 'center', textAlign: 'center' }}>
            <Store size={30} strokeWidth={2.5} aria-hidden="true" />
            <h2 style={{ fontSize: '1.25rem' }}>No active canteens yet</h2>
            <p className="muted">Verified campus canteens will appear here once added by administrators.</p>
          </section>
        ) : (
          <div className="form-stack">
            {canteens.map((canteen) => (
              <Link key={canteen.id} to={`/canteens/${canteen.id}`} className="brutal-card canteen-card">
                <div className="row-between">
                  <h2 style={{ fontSize: '1.2rem' }}>{canteen.name}</h2>
                  <span className="chip chip-lime">Active</span>
                </div>
                <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} strokeWidth={2.5} aria-hidden="true" />
                  {canteen.locationText}
                </p>
                {canteen.description ? <p style={{ fontSize: '0.9rem' }}>{canteen.description}</p> : null}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
