import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Canteen, Category } from '../types/domain';

export async function fetchActiveCanteens(): Promise<Canteen[]> {
  const q = query(
    collection(db, 'canteens'),
    where('status', '==', 'active'),
    orderBy('sortOrder', 'asc'),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((snap) => ({
    ...(snap.data() as Omit<Canteen, 'id'>),
    id: snap.id,
  }));
}

export async function getCanteenById(canteenId: string): Promise<Canteen | null> {
  const snapshot = await getDoc(doc(db, 'canteens', canteenId));
  if (!snapshot.exists()) return null;
  return {
    ...(snapshot.data() as Omit<Canteen, 'id'>),
    id: snapshot.id,
  };
}

export async function fetchActiveCategories(): Promise<Category[]> {
  const q = query(
    collection(db, 'categories'),
    where('active', '==', true),
    orderBy('sortOrder', 'asc'),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((snap) => ({
    ...(snap.data() as Omit<Category, 'id'>),
    id: snap.id,
  }));
}
