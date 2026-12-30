import type { Timestamp } from 'firebase/firestore';

export type AccountType = 'student' | 'lecturer' | 'canteen_staff' | 'admin';
export type PublicAccountType = 'student' | 'lecturer';
export type CampusVerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type AccountStatus = 'active' | 'suspended' | 'disabled';

export interface UserProfile {
  uid: string;
  fullName: string;
  accountType: AccountType;
  departmentId?: string;
  level?: string;
  phoneNumber?: string;
  phoneVerified?: boolean;
  profileCompleted: boolean;
  campusVerificationStatus: CampusVerificationStatus;
  accountStatus: AccountStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserAccess {
  role: AccountType;
  canteenIds: string[];
  disabled: boolean;
  updatedAt: Timestamp;
  updatedBy: string;
}

export interface Canteen {
  id: string;
  name: string;
  description?: string;
  locationText: string;
  openingHours?: Record<string, { open: string; close: string; closed?: boolean }>;
  status: 'active' | 'temporarily_closed' | 'inactive';
  sortOrder: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  sortOrder: number;
}

export interface RatingSummary {
  positiveCount: number;
  negativeCount: number;
  totalCount: number;
  updatedAt: Timestamp;
}

export interface MenuItem {
  id: string;
  name: string;
  normalizedName: string;
  description?: string;
  categoryId: string;
  canteenId: string;
  canteenNameSnapshot: string;
  priceKobo: number;
  currency: 'NGN';
  imagePublicId?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  status: 'draft' | 'published' | 'archived';
  availability: 'available' | 'sold_out' | 'temporarily_unavailable';
  lastConfirmedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
  updatedBy: string;
  version: number;
  ratingSummary?: RatingSummary;
}

export type RatingVoteValue = 'up' | 'down';

export interface ListingReport {
  id: string;
  itemId: string;
  canteenId: string;
  reporterUid: string;
  reason: 'wrong_price' | 'not_available' | 'wrong_canteen' | 'inappropriate' | 'safety_concern' | 'other';
  note?: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed' | 'escalated';
  createdAt: Timestamp;
  resolvedAt?: Timestamp;
  resolvedBy?: string;
}
