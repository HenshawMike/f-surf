import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

interface SearchSheetProps {
  value: string;
  onChange: (next: string) => void;
  onClose: () => void;
}

export function SearchSheet({ value, onChange, onClose }: SearchSheetProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onChange(draft);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [draft, onChange]);

  return (
    <section className="brutal-card sheet-panel" aria-label="Search food listings">
      <div className="row-between">
        <label className="field-label" htmlFor="food-search-input">
          Search food by name
        </label>
        <button type="button" className="icon-btn" style={{ width: 38, height: 38 }} aria-label="Close search" onClick={onClose}>
          <X size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <input
          id="food-search-input"
          type="search"
          className="input"
          placeholder="Try: jollof, rice, suya..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoFocus
        />
        {draft ? (
          <button
            type="button"
            className="btn btn-secondary"
            aria-label="Clear search"
            onClick={() => {
              setDraft('');
              onChange('');
            }}
          >
            Clear
          </button>
        ) : (
          <span className="icon-btn" aria-hidden="true" style={{ pointerEvents: 'none' }}>
            <Search size={18} strokeWidth={2.5} />
          </span>
        )}
      </div>

      <p className="field-hint">
        Matches food names from the start of the name (basic prefix search).
      </p>
    </section>
  );
}
