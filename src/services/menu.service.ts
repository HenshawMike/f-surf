import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { normalizeSearchTerm } from '../lib/format';
import type { MenuItem } from '../types/domain';

export const DEFAULT_FEED_PAGE_SIZE = 12;

export interface FeedFilters {
  canteenId?: string;
  categoryId?: string;
  includeSoldOut?: boolean;
  search?: string;
  minPriceKobo?: number;
  maxPriceKobo?: number;
}

export interface FeedPageResult {
  items: MenuItem[];
  lastCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchPublishedMenuPage(
  filters: FeedFilters = {},
  cursor: QueryDocumentSnapshot<DocumentData> | null = null,
  pageSize: number = DEFAULT_FEED_PAGE_SIZE,
): Promise<FeedPageResult> {
  const constraints: QueryConstraint[] = [where('status', '==', 'published')];

  const normalizedSearch = filters.search ? normalizeSearchTerm(filters.search) : '';

  if (normalizedSearch) {
    constraints.push(
      where('normalizedName', '>=', normalizedSearch),
      where('normalizedName', '<=', `${normalizedSearch}\uf8ff`),
      orderBy('normalizedName', 'asc'),
    );
  } else {
    if (filters.canteenId) {
      constraints.push(where('canteenId', '==', filters.canteenId));
    }
    if (filters.categoryId) {
      constraints.push(where('categoryId', '==', filters.categoryId));
    }
    if (!filters.includeSoldOut) {
      constraints.push(where('availability', '==', 'available'));
    }
    constraints.push(orderBy('lastConfirmedAt', 'desc'));
  }

  if (cursor) {
    constraints.push(startAfter(cursor));
  }

  constraints.push(limit(pageSize + 1));

  const q = query(collection(db, 'menuItems'), ...constraints);
  const snapshot = await getDocs(q);
  const hasMore = snapshot.docs.length > pageSize;
  const pageDocs = hasMore ? snapshot.docs.slice(0, pageSize) : snapshot.docs;

  let items = pageDocs.map((snap) => ({
    ...(snap.data() as Omit<MenuItem, 'id'>),
    id: snap.id,
  }));

  // Secondary client-side refinement only within the paginated slice for combined filters.
  if (normalizedSearch) {
    if (filters.canteenId) items = items.filter((item) => item.canteenId === filters.canteenId);
    if (filters.categoryId) items = items.filter((item) => item.categoryId === filters.categoryId);
    if (!filters.includeSoldOut) items = items.filter((item) => item.availability === 'available');
  }
  if (typeof filters.minPriceKobo === 'number') {
    items = items.filter((item) => item.priceKobo >= filters.minPriceKobo!);
  }
  if (typeof filters.maxPriceKobo === 'number') {
    items = items.filter((item) => item.priceKobo <= filters.maxPriceKobo!);
  }

  return {
    items,
    lastCursor: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] ?? null : null,
    hasMore,
  };
}

export async function getMenuItemById(itemId: string): Promise<MenuItem | null> {
  const snapshot = await getDoc(doc(db, 'menuItems', itemId));
  if (!snapshot.exists()) return null;
  return {
    ...(snapshot.data() as Omit<MenuItem, 'id'>),
    id: snapshot.id,
  };
}
