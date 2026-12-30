import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, ShieldCheck, Store, UserCheck } from 'lucide-react';
import { TopBar } from '../../components/ui/TopBar';
import { adminAssignCanteenStaff, adminUpsertCanteen } from '../../services/admin.service';
import { fetchActiveCanteens } from '../../services/canteen.service';
import { adminResolveReport, fetchReportsByStatus } from '../../services/report.service';
import type { ListingReport } from '../../types/domain';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const canteensQuery = useQuery({ queryKey: ['canteens', 'active'], queryFn: fetchActiveCanteens });

  const [canteenName, setCanteenName] = useState('');
  const [locationText, setLocationText] = useState('');
  const [canteenDesc, setCanteenDesc] = useState('');

  const [staffUid, setStaffUid] = useState('');
  const [staffCanteenId, setStaffCanteenId] = useState('');
  const [staffActive, setStaffActive] = useState(true);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reportFilter, setReportFilter] = useState<ListingReport['status']>('escalated');

  const reportsQuery = useQuery({
    queryKey: ['admin', 'reports', reportFilter],
    queryFn: () => fetchReportsByStatus(reportFilter),
  });

  const handleResolveReport = async (
    reportId: string,
    status: Exclude<ListingReport['status'], 'open'>,
  ) => {
    setFeedback(null);
    setErrorMsg(null);
    try {
      await adminResolveReport({ reportId, status });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'reports', reportFilter] });
      setFeedback(`Report marked ${status.replace('_', ' ')}.`);
    } catch {
      setErrorMsg('Could not update report status.');
    }
  };

  const handleAddCanteen = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await adminUpsertCanteen({
        name: canteenName.trim(),
        locationText: locationText.trim(),
        description: canteenDesc.trim() || undefined,
        status: 'active',
        sortOrder: (canteensQuery.data?.length ?? 0) + 1,
      });
      await queryClient.invalidateQueries({ queryKey: ['canteens', 'active'] });
      setCanteenName('');
      setLocationText('');
      setCanteenDesc('');
      setFeedback('Canteen saved.');
    } catch {
      setErrorMsg('Could not save canteen. Check admin permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignStaff = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await adminAssignCanteenStaff({
        targetUid: staffUid.trim(),
        canteenId: staffCanteenId,
        active: staffActive,
      });
      setStaffUid('');
      setFeedback(`Staff assignment ${staffActive ? 'granted' : 'revoked'}.`);
    } catch {
      setErrorMsg('Could not update staff assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <TopBar />

      <main className="feed-main">
        <div className="row-between">
          <h1 style={{ fontSize: '1.6rem' }}>Admin console</h1>
          <span className="chip chip-dark">
            <ShieldCheck size={12} strokeWidth={2.5} aria-hidden="true" />
            Protected
          </span>
        </div>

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

        <section className="brutal-card auth-card">
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Store size={18} strokeWidth={2.5} aria-hidden="true" />
            Add campus canteen
          </h2>
          <form className="form-stack" onSubmit={handleAddCanteen}>
            <div className="field">
              <label className="field-label" htmlFor="admin-canteen-name">
                Canteen name
              </label>
              <input
                id="admin-canteen-name"
                type="text"
                className="input"
                value={canteenName}
                onChange={(e) => setCanteenName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="admin-canteen-loc">
                Campus location cue
              </label>
              <input
                id="admin-canteen-loc"
                type="text"
                className="input"
                placeholder="e.g. Beside Faculty of Science"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="admin-canteen-desc">
                Description (optional)
              </label>
              <input
                id="admin-canteen-desc"
                type="text"
                className="input"
                value={canteenDesc}
                onChange={(e) => setCanteenDesc(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              Save canteen
            </button>
          </form>
        </section>

        <section className="brutal-card auth-card">
          <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserCheck size={18} strokeWidth={2.5} aria-hidden="true" />
            Assign or revoke canteen staff
          </h2>
          <form className="form-stack" onSubmit={handleAssignStaff}>
            <div className="field">
              <label className="field-label" htmlFor="admin-staff-uid">
                User UID
              </label>
              <input
                id="admin-staff-uid"
                type="text"
                className="input"
                placeholder="Firebase Auth UID"
                value={staffUid}
                onChange={(e) => setStaffUid(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="admin-staff-canteen">
                Canteen
              </label>
              <select
                id="admin-staff-canteen"
                className="select"
                value={staffCanteenId}
                onChange={(e) => setStaffCanteenId(e.target.value)}
                required
              >
                <option value="">Select canteen</option>
                {(canteensQuery.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="admin-staff-action">
                Action
              </label>
              <select
                id="admin-staff-action"
                className="select"
                value={staffActive ? 'grant' : 'revoke'}
                onChange={(e) => setStaffActive(e.target.value === 'grant')}
              >
                <option value="grant">Assign staff access</option>
                <option value="revoke">Revoke staff access</option>
              </select>
            </div>
            <button type="submit" className="btn btn-dark" disabled={submitting}>
              Update staff assignment
            </button>
          </form>
        </section>

        <section className="brutal-card auth-card">
          <div className="row-between">
            <h2 style={{ fontSize: '1.2rem' }}>Report moderation queue</h2>
            <select
              aria-label="Filter reports by status"
              className="select"
              style={{ width: 'auto', minHeight: 38 }}
              value={reportFilter}
              onChange={(e) => setReportFilter(e.target.value as ListingReport['status'])}
            >
              <option value="escalated">Escalated</option>
              <option value="open">Open</option>
              <option value="under_review">Under review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          {reportsQuery.isLoading ? (
            <p className="muted">Loading reports...</p>
          ) : (reportsQuery.data ?? []).length === 0 ? (
            <p className="muted">No reports in this queue.</p>
          ) : (
            <div className="form-stack">
              {(reportsQuery.data ?? []).map((report) => (
                <div
                  key={report.id}
                  style={{
                    padding: 12,
                    backgroundColor: 'var(--color-soft-oat)',
                    border: '2px solid var(--color-noir)',
                    borderRadius: 8,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div className="row-between">
                    <span className="chip chip-chilli">{report.reason.replace('_', ' ')}</span>
                    <span className="chip chip-dark">{report.status.replace('_', ' ')}</span>
                  </div>
                  <p style={{ fontSize: '0.88rem' }}>
                    Item: <code>{report.itemId}</code> · Canteen: <code>{report.canteenId}</code>
                  </p>
                  {report.note ? <p style={{ fontSize: '0.9rem' }}>{report.note}</p> : null}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: 34, fontSize: '0.8rem' }}
                      onClick={() => void handleResolveReport(report.id, 'under_review')}
                    >
                      Under review
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ minHeight: 34, fontSize: '0.8rem' }}
                      onClick={() => void handleResolveReport(report.id, 'resolved')}
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ minHeight: 34, fontSize: '0.8rem' }}
                      onClick={() => void handleResolveReport(report.id, 'dismissed')}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
