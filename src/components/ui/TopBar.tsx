import { ListFilter, Search, Store, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { ThemeToggle } from './ThemeToggle';

interface TopBarProps {
  onToggleSearch?: () => void;
  onToggleFilter?: () => void;
  searchActive?: boolean;
  filterActive?: boolean;
  filterCount?: number;
}

export function TopBar({
  onToggleSearch,
  onToggleFilter,
  searchActive = false,
  filterActive = false,
  filterCount = 0,
}: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="top-bar-inner">
        <BrandMark to="/feed" />

        <nav className="top-bar-actions" aria-label="Primary actions">
          {onToggleSearch ? (
            <button
              type="button"
              className={`icon-btn ${searchActive ? 'icon-btn-active' : ''}`}
              aria-label="Search food"
              aria-expanded={searchActive}
              onClick={onToggleSearch}
            >
              <Search size={18} strokeWidth={2.5} aria-hidden="true" />
            </button>
          ) : null}

          {onToggleFilter ? (
            <button
              type="button"
              className={`icon-btn ${filterActive || filterCount > 0 ? 'icon-btn-active' : ''}`}
              aria-label={filterCount > 0 ? `Filter food (${filterCount} active)` : 'Filter food'}
              aria-expanded={filterActive}
              onClick={onToggleFilter}
            >
              <ListFilter size={18} strokeWidth={2.5} aria-hidden="true" />
            </button>
          ) : null}

          <ThemeToggle />

          <Link to="/canteens" className="icon-btn" aria-label="Browse canteens">
            <Store size={18} strokeWidth={2.5} aria-hidden="true" />
          </Link>

          <Link to="/profile" className="icon-btn" aria-label="Open profile">
            <UserRound size={18} strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
