import { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { FeedFilters } from '../../services/menu.service';
import type { Canteen, Category } from '../../types/domain';

interface FilterSheetProps {
  filters: FeedFilters;
  canteens: Canteen[];
  categories: Category[];
  onApply: (next: FeedFilters) => void;
  onClose: () => void;
}

export function FilterSheet({ filters, canteens, categories, onApply, onClose }: FilterSheetProps) {
  const [canteenId, setCanteenId] = useState(filters.canteenId ?? '');
  const [categoryId, setCategoryId] = useState(filters.categoryId ?? '');
  const [includeSoldOut, setIncludeSoldOut] = useState(Boolean(filters.includeSoldOut));
  const [minPrice, setMinPrice] = useState(
    typeof filters.minPriceKobo === 'number' ? String(Math.round(filters.minPriceKobo / 100)) : '',
  );
  const [maxPrice, setMaxPrice] = useState(
    typeof filters.maxPriceKobo === 'number' ? String(Math.round(filters.maxPriceKobo / 100)) : '',
  );

  const handleApply = () => {
    const minNaira = Number(minPrice);
    const maxNaira = Number(maxPrice);
    onApply({
      search: filters.search,
      canteenId: canteenId || undefined,
      categoryId: categoryId || undefined,
      includeSoldOut,
      minPriceKobo: minPrice.trim() !== '' && Number.isFinite(minNaira) && minNaira >= 0 ? Math.round(minNaira * 100) : undefined,
      maxPriceKobo: maxPrice.trim() !== '' && Number.isFinite(maxNaira) && maxNaira >= 0 ? Math.round(maxNaira * 100) : undefined,
    });
    onClose();
  };

  const handleClear = () => {
    setCanteenId('');
    setCategoryId('');
    setIncludeSoldOut(false);
    setMinPrice('');
    setMaxPrice('');
    onApply({ search: filters.search });
    onClose();
  };

  return (
    <section className="brutal-card sheet-panel" aria-label="Filter food listings">
      <div className="row-between">
        <h2 style={{ fontSize: '1.15rem' }}>Filter food</h2>
        <button type="button" className="icon-btn" style={{ width: 38, height: 38 }} aria-label="Close filters" onClick={onClose}>
          <X size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="filter-canteen">
          Canteen
        </label>
        <select id="filter-canteen" className="select" value={canteenId} onChange={(e) => setCanteenId(e.target.value)}>
          <option value="">All canteens</option>
          {canteens.map((canteen) => (
            <option key={canteen.id} value={canteen.id}>
              {canteen.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="filter-category">
          Category
        </label>
        <select id="filter-category" className="select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="price-grid">
        <div className="field">
          <label className="field-label" htmlFor="filter-min-price">
            Min price (₦)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            inputMode="numeric"
            className="input"
            placeholder="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="filter-max-price">
            Max price (₦)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            inputMode="numeric"
            className="input"
            placeholder="Any"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>
      </div>

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          minHeight: 44,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={includeSoldOut}
          onChange={(e) => setIncludeSoldOut(e.target.checked)}
          style={{ width: 18, height: 18, accentColor: 'var(--color-midnight-oil)' }}
        />
        <span>Include sold-out listings</span>
      </label>

      <div className="row-between">
        <button type="button" className="btn btn-secondary" onClick={handleClear}>
          <RotateCcw size={15} strokeWidth={2.5} aria-hidden="true" />
          Clear all
        </button>
        <button type="button" className="btn btn-primary" onClick={handleApply}>
          Apply filters
        </button>
      </div>
    </section>
  );
}
