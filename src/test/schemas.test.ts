import { describe, expect, it } from 'vitest';
import type { Timestamp } from 'firebase/firestore';
import { isProfileComplete, normalizePhoneNumber, profileSetupSchema } from '../lib/schemas';
import type { UserProfile } from '../types/domain';

const fakeTimestamp = {} as Timestamp;

function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    uid: 'user-123',
    fullName: 'Ada Obi',
    accountType: 'student',
    departmentId: 'computer-science',
    level: '200',
    phoneVerified: false,
    profileCompleted: true,
    campusVerificationStatus: 'unverified',
    accountStatus: 'active',
    createdAt: fakeTimestamp,
    updatedAt: fakeTimestamp,
    ...overrides,
  };
}

describe('profileSetupSchema', () => {
  it('requires level for students', () => {
    const result = profileSetupSchema.safeParse({
      fullName: 'Ada Obi',
      accountType: 'student',
      departmentId: 'computer-science',
      level: '',
      phoneNumber: '',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes('level'))).toBe(true);
    }
  });

  it('allows lecturers without level', () => {
    const result = profileSetupSchema.safeParse({
      fullName: 'Dr. Chidi Eze',
      accountType: 'lecturer',
      departmentId: 'economics',
      level: '',
      phoneNumber: '',
    });
    expect(result.success).toBe(true);
  });

  it('rejects self-selecting privileged account types', () => {
    const result = profileSetupSchema.safeParse({
      fullName: 'Sneaky User',
      accountType: 'admin',
      departmentId: 'computer-science',
      level: '400',
    });
    expect(result.success).toBe(false);
  });
});

describe('normalizePhoneNumber', () => {
  it('strips spaces and dashes', () => {
    expect(normalizePhoneNumber('+234 801-234-5678')).toBe('+2348012345678');
  });

  it('returns undefined for empty strings', () => {
    expect(normalizePhoneNumber('   ')).toBeUndefined();
  });
});

describe('isProfileComplete', () => {
  it('returns false for null or incomplete profiles', () => {
    expect(isProfileComplete(null)).toBe(false);
    expect(isProfileComplete(makeProfile({ profileCompleted: false }))).toBe(false);
    expect(isProfileComplete(makeProfile({ accountType: 'student', level: undefined }))).toBe(false);
  });

  it('returns true for complete student and lecturer profiles', () => {
    expect(isProfileComplete(makeProfile())).toBe(true);
    expect(isProfileComplete(makeProfile({ accountType: 'lecturer', level: undefined }))).toBe(true);
  });
});
