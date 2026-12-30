import { useCallback, useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { AlertCircle, RefreshCw, RotateCcw, UtensilsCrossed, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { FoodCard } from '../../components/food/FoodCard';
import { SkeletonCard } from '../../components/food/SkeletonCard';
import { TopBar } from '../../components/ui/TopBar';
import { FilterSheet } from '../filters/FilterSheet';
import { ReportSheet } from '../reports/ReportSheet';
import { SearchSheet } from '../search/SearchSheet';
import { fetchActiveCanteens, fetchActiveCategories } from '../../services/canteen.service';
import { fetchPublishedMenuPage, type FeedFilters } from '../../services/menu.service';
import { submitFoodRating } from '../../services/rating.service';
import type { MenuItem, RatingVoteValue } from '../../types/domain';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';

export function FeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [reportingItem, setReportingItem] = useState<MenuItem | null>(null);
  const [userVotes, setUserVotes] = useState<Record<string, RatingVoteValue | null>>({});
  const [ratingSummaries, setRatingSummaries] = useState<
    Record<string, { positiveCount: number; negativeCount: number; totalCount: number }>
  >({});
  const [pendingVoteItemId, setPendingVoteItemId] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const filters: FeedFilters = useMemo(() => {
    const min = searchParams.get('min');
    const max = searchParams.get('max');
    return {
      search: searchParams.get('q') ?? undefined,
      canteenId: searchParams.get('canteen') ?? undefined,
      categoryId: searchParams.get('category') ?? undefined,
      includeSoldOut: searchParams.get('soldOut') === '1',
      minPriceKobo: min ? Number(min) : undefined,
      maxPriceKobo: max ? Number(max) : undefined,
    };
  }, [searchParams]);

  const updateFilters = useCallback(
    (next: FeedFilters) => {
      const params = new URLSearchParams();
      if (next.search?.trim()) params.set('q', next.search.trim());
      if (next.canteenId) params.set('canteen', next.canteenId);
      if (next.categoryId) params.set('category', next.categoryId);
      if (next.includeSoldOut) params.set('soldOut', '1');
      if (typeof next.minPriceKobo === 'number') params.set('min', String(next.minPriceKobo));
      if (typeof next.maxPriceKobo === 'number') params.set('max', String(next.maxPriceKobo));
      setSearchParams(params, { replace: true });
    },
    [setSearchParams],
  );

  const canteensQuery = useQuery({
    queryKey: ['canteens', 'active'],
    queryFn: fetchActiveCanteens,
    staleTime: 5 * 60_000,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'active'],
    queryFn: fetchActiveCategories,
    staleTime: 5 * 60_000,
  });

  const feedQuery = useInfiniteQuery({
    queryKey: ['menuItems', 'feed', filters],
    initialPageParam: null as QueryDocumentSnapshot<DocumentData> | null,
    queryFn: ({ pageParam }) => fetchPublishedMenuPage(filters, pageParam),
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.lastCursor : undefined),
  });

  const items = useMemo(
    () => feedQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [feedQuery.data],
  );

  const canteenMap = useMemo(
    () => new Map((canteensQuery.data ?? []).map((c) => [c.id, c.name])),
    [canteensQuery.data],
  );

  const categoryMap = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((c) => [c.id, c.name])),
    [categoriesQuery.data],
  );

  const activeFilterCount =
    (filters.canteenId ? 1 : 0) +
    (filters.categoryId ? 1 : 0) +
    (filters.includeSoldOut ? 1 : 0) +
    (typeof filters.minPriceKobo === 'number' ? 1 : 0) +
    (typeof filters.maxPriceKobo === 'number' ? 1 : 0);

  const hasAnyFilter = activeFilterCount > 0 || Boolean(filters.search);

  const handleVote = useCallback(async (item: MenuItem, vote: RatingVoteValue | null) => {
    setActionNotice(null);
    setPendingVoteItemId(item.id);
    try {
      const res = await submitFoodRating(item.id, vote);
      setUserVotes((prev) => ({ ...prev, [item.id]: res.userVote }));
      setRatingSummaries((prev) => ({ ...prev, [item.id]: res.ratingSummary }));
    } catch {
      setActionNotice(`Could not save your vote for "${item.name}". Please try again.`);
    } finally {
      setPendingVoteItemId(null);
    }
  }, []);

  const handleReport = useCallback((item: MenuItem) => {
    setActionNotice(null);
    setReportingItem(item);
  }, []);

  return (
    <div className="page-shell">
      <TopBar
        searchActive={showSearch}
        filterActive={showFilters}
        filterCount={activeFilterCount}
        onToggleSearch={() => {
          setShowSearch((prev) => !prev);
          setShowFilters(false);
        }}
        onToggleFilter={() => {
          setShowFilters((prev) => !prev);
          setShowSearch(false);
        }}
      />

      <main className="feed-main">
        <div className="row-between">
          <span className="chip chip-dark">AJU Campus</span>
          {reportingItem ? (
          <ReportSheet
            item={reportingItem}
            onClose={() => setReportingItem(null)}
            onSubmitted={(msg) => setActionNotice(msg)}
          />
        ) : null}

        {hasAnyFilter ? (
            <button
              type="button"
              className="filter-chip-btn"
              onClick={() => updateFilters({})}
              style={{ backgroundColor: 'var(--color-white)' }}
            >
              <RotateCcw size={13} strokeWidth={2.5} aria-hidden="true" />
              Clear all
            </button>
          ) : null}
        </div>

        {isOffline ? (
          <div className="alert alert-info" role="status">
            <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
            <span>You appear to be offline. Showing any cached listings; reconnect to refresh.</span>
          </div>
        ) : null}

        {actionNotice ? (
          <div className="alert alert-info row-between" role="status">
            <span>{actionNotice}</span>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 32, height: 32, flexShrink: 0 }}
              aria-label="Dismiss notice"
              onClick={() => setActionNotice(null)}
            >
              <X size={14} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {showSearch ? (
          <SearchSheet
            value={filters.search ?? ''}
            onChange={(nextSearch) => updateFilters({ ...filters, search: nextSearch || undefined })}
            onClose={() => setShowSearch(false)}
          />
        ) : null}

        {showFilters ? (
          <FilterSheet
            filters={filters}
            canteens={canteensQuery.data ?? []}
            categories={categoriesQuery.data ?? []}
            onApply={updateFilters}
            onClose={() => setShowFilters(false)}
          />
        ) : null}

        {reportingItem ? (
          <ReportSheet
            item={reportingItem}
            onClose={() => setReportingItem(null)}
            onSubmitted={(msg) => setActionNotice(msg)}
          />
        ) : null}

        {hasAnyFilter ? (
          <div className="filter-chips" aria-label="Active filters">
            {filters.search ? (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateFilters({ ...filters, search: undefined })}
                aria-label={`Remove search filter ${filters.search}`}
              >
                Search: {filters.search}
                <X size={12} strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : null}
            {filters.canteenId ? (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateFilters({ ...filters, canteenId: undefined })}
              >
                {canteenMap.get(filters.canteenId) ?? 'Canteen'}
                <X size={12} strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : null}
            {filters.categoryId ? (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateFilters({ ...filters, categoryId: undefined })}
              >
                {categoryMap.get(filters.categoryId) ?? 'Category'}
                <X size={12} strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : null}
            {filters.includeSoldOut ? (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateFilters({ ...filters, includeSoldOut: false })}
              >
                Including sold out
                <X size={12} strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : null}
            {typeof filters.minPriceKobo === 'number' ? (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateFilters({ ...filters, minPriceKobo: undefined })}
              >
                Min ₦{Math.round(filters.minPriceKobo / 100)}
                <X size={12} strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : null}
            {typeof filters.maxPriceKobo === 'number' ? (
              <button
                type="button"
                className="filter-chip-btn"
                onClick={() => updateFilters({ ...filters, maxPriceKobo: undefined })}
              >
                Max ₦{Math.round(filters.maxPriceKobo / 100)}
                <X size={12} strokeWidth={2.5} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}

        {feedQuery.isLoading ? (
          <div className="feed-list" aria-busy="true" aria-label="Loading food feed">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : feedQuery.isError ? (
          <section className="brutal-card auth-card">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>Could not load food listings. Please check your connection and try again.</span>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => void feedQuery.refetch()}>
              <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />
              Retry
            </button>
          </section>
        ) : items.length === 0 ? (
          <section className="brutal-card auth-card" style={{ alignItems: 'center', textAlign: 'center' }}>
            <UtensilsCrossed size={32} strokeWidth={2.5} aria-hidden="true" />
            <h1 style={{ fontSize: '1.35rem' }}>
              {hasAnyFilter ? 'No meals match those filters' : 'No published meals yet'}
            </h1>
            <p className="muted">
              {hasAnyFilter
                ? 'Try clearing a filter or broadening your search term.'
                : 'Participating campus canteens will appear here once listings are published in Phase 3.'}
            </p>
            {reportingItem ? (
          <ReportSheet
            item={reportingItem}
            onClose={() => setReportingItem(null)}
            onSubmitted={(msg) => setActionNotice(msg)}
          />
        ) : null}

        {hasAnyFilter ? (
              <button type="button" className="btn btn-primary" onClick={() => updateFilters({})}>
                <RotateCcw size={16} strokeWidth={2.5} aria-hidden="true" />
                Clear filters
              </button>
            ) : null}
          </section>
        ) : (
          <>
            <div className="feed-list">
              {items.map((item) => (
                <FoodCard
                  key={item.id}
                  item={item}
                  userVote={userVotes[item.id] ?? null}
                  ratingSummaryOverride={ratingSummaries[item.id]}
                  votePending={pendingVoteItemId === item.id}
                  onVote={(target, vote) => void handleVote(target, vote)}
                  onReport={handleReport}
                />
              ))}
            </div>

            {feedQuery.hasNextPage ? (
              <button
                type="button"
                className="btn btn-primary btn-full"
                disabled={feedQuery.isFetchingNextPage}
                onClick={() => void feedQuery.fetchNextPage()}
              >
                {feedQuery.isFetchingNextPage ? 'Loading more meals...' : 'Load more meals'}
              </button>
            ) : (
              <p className="muted" style={{ textAlign: 'center', padding: '8px 0' }}>
                You&apos;ve reached the end of the published menu.
              </p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
