import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type FieldValue,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  normalizePhoneNumber,
  type ProfileSetupInput,
  type ProfileUpdateInput,
} from '../lib/schemas';
import type { UserAccess, UserProfile } from '../types/domain';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) {
    return null;
  }
  return snapshot.data() as UserProfile;
}

export async function getUserAccess(uid: string): Promise<UserAccess | null> {
  const snapshot = await getDoc(doc(db, 'userAccess', uid));
  if (!snapshot.exists()) {
    return null;
  }
  return snapshot.data() as UserAccess;
}

export async function createUserProfile(uid: string, input: ProfileSetupInput): Promise<void> {
  const phoneNumber = normalizePhoneNumber(input.phoneNumber);
  const payload: Record<string, string | boolean | FieldValue> = {
    uid,
    fullName: input.fullName.trim(),
    accountType: input.accountType,
    departmentId: input.departmentId.trim(),
    phoneVerified: false,
    profileCompleted: true,
    campusVerificationStatus: 'unverified',
    accountStatus: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.accountType === 'student' && input.level) {
    payload.level = input.level.trim();
  }

  if (phoneNumber) {
    payload.phoneNumber = phoneNumber;
  }

  await setDoc(doc(db, 'users', uid), payload);
}

export async function updateUserProfile(
  uid: string,
  accountType: UserProfile['accountType'],
  input: ProfileUpdateInput,
): Promise<void> {
  const phoneNumber = normalizePhoneNumber(input.phoneNumber);
  const payload: Record<string, string | boolean | FieldValue> = {
    fullName: input.fullName.trim(),
    departmentId: input.departmentId.trim(),
    profileCompleted: true,
    updatedAt: serverTimestamp(),
  };

  if (accountType === 'student' && input.level) {
    payload.level = input.level.trim();
  }

  if (phoneNumber) {
    payload.phoneNumber = phoneNumber;
  }

  await updateDoc(doc(db, 'users', uid), payload);
}
