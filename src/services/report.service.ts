import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../lib/firebase';
import type { ListingReport } from '../types/domain';

export const REPORT_REASON_OPTIONS: Array<{ value: ListingReport['reason']; label: string }> = [
  { value: 'wrong_price', label: 'Wrong price' },
  { value: 'not_available', label: 'Not available / sold out' },
  { value: 'wrong_canteen', label: 'Wrong canteen' },
  { value: 'safety_concern', label: 'Safety concern (escalated)' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Other issue' },
];

export async function submitListingReport(payload: {
  itemId: string;
  reason: ListingReport['reason'];
  note?: string;
}): Promise<{ ok: boolean; reportId: string; status: ListingReport['status'] }> {
  const callable = httpsCallable<
    { itemId: string; reason: ListingReport['reason']; note?: string },
    { ok: boolean; reportId: string; status: ListingReport['status'] }
  >(functions, 'submitListingReport');
  const res = await callable(payload);
  return res.data;
}

export async function fetchReportsByStatus(
  status: ListingReport['status'],
  pageSize = 30,
): Promise<ListingReport[]> {
  const q = query(
    collection(db, 'listingReports'),
    where('status', '==', status),
    orderBy('createdAt', 'desc'),
    limit(pageSize),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((snap) => ({
    ...(snap.data() as Omit<ListingReport, 'id'>),
    id: snap.id,
  }));
}

export async function adminResolveReport(payload: {
  reportId: string;
  status: Exclude<ListingReport['status'], 'open'>;
}): Promise<{ ok: boolean; reportId: string; status: ListingReport['status'] }> {
  const callable = httpsCallable<
    { reportId: string; status: Exclude<ListingReport['status'], 'open'> },
    { ok: boolean; reportId: string; status: ListingReport['status'] }
  >(functions, 'adminResolveReport');
  const res = await callable(payload);
  return res.data;
}
