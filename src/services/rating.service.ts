import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../lib/firebase';
import type { RatingVoteValue } from '../types/domain';

export interface SubmitRatingResponse {
  ok: boolean;
  itemId: string;
  userVote: RatingVoteValue | null;
  ratingSummary: {
    positiveCount: number;
    negativeCount: number;
    totalCount: number;
  };
}

export async function getUserVoteForItem(itemId: string, uid: string): Promise<RatingVoteValue | null> {
  const snap = await getDoc(doc(db, 'menuItems', itemId, 'ratings', uid));
  if (!snap.exists()) return null;
  const vote = snap.data()?.vote;
  return vote === 'up' || vote === 'down' ? vote : null;
}

export async function submitFoodRating(
  itemId: string,
  vote: RatingVoteValue | null,
): Promise<SubmitRatingResponse> {
  const callable = httpsCallable<
    { itemId: string; vote: RatingVoteValue | null },
    SubmitRatingResponse
  >(functions, 'submitFoodRating');
  const res = await callable({ itemId, vote });
  return res.data;
}
