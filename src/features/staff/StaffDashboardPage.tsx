import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Edit3, Plus, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { AvailabilityBadge } from '../../components/food/AvailabilityBadge';
import { FreshnessLabel } from '../../components/food/FreshnessLabel';
import { TopBar } from '../../components/ui/TopBar';
import { formatPriceKobo } from '../../lib/format';
import { fetchActiveCanteens } from '../../services/canteen.service';
import { fetchStaffMenuItems, updateMenuAvailability } from '../../services/staff.service';
import type { MenuItem } from '../../types/domain';

export function StaffDashboardPage() {
  const { role, canteenIds } = useAuth();
  const queryClient = useQueryClient();
  const [selectedCanteenId, setSelectedCanteenId] = useState<string>(canteenIds[0] ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const canteensQuery = useQuery({
    queryKey: ['canteens', 'active'],
    queryFn: fetchActiveCanteens,
  });

  const availableCanteens =
    role === 'admin'
      ? canteensQuery.data ?? []
      : (canteensQuery.data ?? []).filter((c) => canteenIds.includes(c.id));

  const activeCanteenId = selectedCanteenId || availableCanteens[0]?.id || '';

  const menuQuery = useQuery({
    queryKey: ['staff', 'menuItems', activeCanteenId],
    queryFn: () => fetchStaffMenuItems(activeCanteenId),
    enabled: Boolean(activeCanteenId),
  });

  const handleAvailability = async (item: MenuItem, availability: MenuItem['availability']) => {
    setFeedback(null);
    setErrorMsg(null);
    setUpdatingId(item.id);
    try {
      await updateMenuAvailability(item.id, availability);
      await queryClient.invalidateQueries({ queryKey: ['staff', 'menuItems', activeCanteenId] });
      setFeedback(`Updated "${item.name}" to ${availability.replace('_', ' ')}.`);
    } catch {
      setErrorMsg(`Could not update availability for "${item.name}".`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="page-shell">
      <TopBar />

      <main className="feed-main">
        <div className="row-between">
          <h1 style={{ fontSize: '1.6rem' }}>Staff workspace</h1>
          {activeCanteenId ? (
            <Link to={`/staff/menu/new?canteen=${activeCanteenId}`} className="btn btn-primary">
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              Add meal
            </Link>
          ) : null}
        </div>

        {availableCanteens.length > 1 ? (
          <div className="field">
            <label className="field-label" htmlFor="staff-canteen-select">
              Managing canteen
            </label>
            <select
              id="staff-canteen-select"
              className="select"
              value={activeCanteenId}
              onChange={(e) => setSelectedCanteenId(e.target.value)}
            >
              {availableCanteens.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {feedback ? (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        ) : null}

        {!activeCanteenId ? (
          <section className="brutal-card auth-card">
            <h2 style={{ fontSize: '1.2rem' }}>No canteen assigned</h2>
            <p className="muted">Ask an f-surf administrator to assign your account to a campus canteen.</p>
          </section>
        ) : menuQuery.isLoading ? (
          <div className="brutal-card auth-card">Loading canteen menu...</div>
        ) : menuQuery.isError ? (
          <section className="brutal-card auth-card">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>Could not load menu items for this canteen.</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => void menuQuery.refetch()}>
              <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />
              Retry
            </button>
          </section>
        ) : (menuQuery.data ?? []).length === 0 ? (
          <section className="brutal-card auth-card">
            <p className="muted">No menu items yet for this canteen. Add your first meal to get started.</p>
          </section>
        ) : (
          <div className="form-stack">
            {(menuQuery.data ?? []).map((item) => (
              <article key={item.id} className="brutal-card sheet-panel">
                <div className="row-between">
                  <div>
                    <h2 style={{ fontSize: '1.15rem' }}>{item.name}</h2>
                    <span className="food-card-price" style={{ fontSize: '1rem' }}>
                      {formatPriceKobo(item.priceKobo)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="chip chip-dark">{item.status}</span>
                    <AvailabilityBadge availability={item.availability} />
                  </div>
                </div>

                <FreshnessLabel lastConfirmedAt={item.lastConfirmedAt} />

                <div className="row-between">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: 38, fontSize: '0.82rem' }}
                      disabled={updatingId === item.id || item.availability === 'available'}
                      onClick={() => void handleAvailability(item, 'available')}
                    >
                      Mark available
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ minHeight: 38, fontSize: '0.82rem' }}
                      disabled={updatingId === item.id || item.availability === 'sold_out'}
                      onClick={() => void handleAvailability(item, 'sold_out')}
                    >
                      Mark sold out
                    </button>
                  </div>
                  <Link
                    to={`/staff/menu/${item.id}/edit?canteen=${activeCanteenId}`}
                    className="btn btn-secondary"
                    style={{ minHeight: 38, fontSize: '0.82rem' }}
                  >
                    <Edit3 size={14} strokeWidth={2.5} aria-hidden="true" />
                    Edit
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
