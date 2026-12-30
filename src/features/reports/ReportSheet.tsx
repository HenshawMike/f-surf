import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Flag, X } from 'lucide-react';
import { REPORT_REASON_OPTIONS, submitListingReport } from '../../services/report.service';
import type { ListingReport, MenuItem } from '../../types/domain';

interface ReportSheetProps {
  item: MenuItem;
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

export function ReportSheet({ item, onClose, onSubmitted }: ReportSheetProps) {
  const [reason, setReason] = useState<ListingReport['reason']>('wrong_price');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await submitListingReport({
        itemId: item.id,
        reason,
        note: note.trim() || undefined,
      });
      onSubmitted(
        res.status === 'escalated'
          ? `Safety report for "${item.name}" was escalated for urgent review.`
          : `Report submitted for "${item.name}". Thank you for helping keep menus accurate.`,
      );
      onClose();
    } catch {
      setErrorMsg('Could not submit your report right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="brutal-card sheet-panel" aria-label={`Report an issue with ${item.name}`}>
      <div className="row-between">
        <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Flag size={18} strokeWidth={2.5} aria-hidden="true" />
          Report listing: {item.name}
        </h2>
        <button type="button" className="icon-btn" style={{ width: 38, height: 38 }} aria-label="Close report form" onClick={onClose}>
          <X size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>

      <p className="muted" style={{ fontSize: '0.86rem' }}>
        Reports are private and separate from meal recommendation votes.
      </p>

      {errorMsg ? (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <form className="form-stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label" htmlFor="report-reason">
            What&apos;s the issue?
          </label>
          <select
            id="report-reason"
            className="select"
            value={reason}
            onChange={(e) => setReason(e.target.value as ListingReport['reason'])}
          >
            {REPORT_REASON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="report-note">
            Extra details <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
          </label>
          <textarea
            id="report-note"
            className="input"
            rows={3}
            maxLength={1000}
            style={{ padding: 12, resize: 'vertical' }}
            placeholder="Share helpful details (e.g. actual price seen at the counter)."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="row-between">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-danger" disabled={submitting}>
            <CheckCircle2 size={16} strokeWidth={2.5} aria-hidden="true" />
            {submitting ? 'Submitting...' : 'Submit report'}
          </button>
        </div>
      </form>
    </section>
  );
}
