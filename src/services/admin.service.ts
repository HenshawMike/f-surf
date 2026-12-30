import { httpsCallable } from 'firebase/functions';
import { functions } from '../lib/firebase';
import type { Canteen } from '../types/domain';

export interface UpsertCanteenPayload {
  canteenId?: string;
  name: string;
  description?: string;
  locationText: string;
  status: Canteen['status'];
  sortOrder: number;
}

export async function adminUpsertCanteen(payload: UpsertCanteenPayload): Promise<{ ok: boolean; canteenId: string }> {
  const callable = httpsCallable<UpsertCanteenPayload, { ok: boolean; canteenId: string }>(
    functions,
    'adminUpsertCanteen',
  );
  const res = await callable(payload);
  return res.data;
}

export async function adminAssignCanteenStaff(payload: {
  targetUid: string;
  canteenId: string;
  active: boolean;
}): Promise<{ ok: boolean; targetUid: string; canteenId: string; active: boolean }> {
  const callable = httpsCallable<
    { targetUid: string; canteenId: string; active: boolean },
    { ok: boolean; targetUid: string; canteenId: string; active: boolean }
  >(functions, 'adminAssignCanteenStaff');
  const res = await callable(payload);
  return res.data;
}
