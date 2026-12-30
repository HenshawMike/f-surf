import { createHash } from 'node:crypto';
import * as admin from 'firebase-admin';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { z } from 'zod';

admin.initializeApp();

const cloudinaryApiKey = defineSecret('CLOUDINARY_API_KEY');
const cloudinaryApiSecret = defineSecret('CLOUDINARY_API_SECRET');

const ALLOWED_ROLES = ['student', 'lecturer', 'canteen_staff', 'admin'] as const;
const MENU_STATUSES = ['draft', 'published', 'archived'] as const;
const MENU_AVAILABILITIES = ['available', 'sold_out', 'temporarily_unavailable'] as const;
const CANTEEN_STATUSES = ['active', 'temporarily_closed', 'inactive'] as const;

type AuthContext = { uid: string; token: Record<string, unknown> };

function requireActiveAuth(request: { auth?: AuthContext }): AuthContext {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in is required.');
  }
  if (request.auth.token.disabled === true) {
    throw new HttpsError('permission-denied', 'Account is disabled.');
  }
  return request.auth;
}

function requireAdmin(request: { auth?: AuthContext }): AuthContext {
  const auth = requireActiveAuth(request);
  if (auth.token.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin privileges are required.');
  }
  return auth;
}

function requireStaffForCanteen(request: { auth?: AuthContext }, canteenId: string): AuthContext {
  const auth = requireActiveAuth(request);
  if (auth.token.role === 'admin') {
    return auth;
  }
  const tokenCanteens = Array.isArray(auth.token.canteenIds) ? auth.token.canteenIds : [];
  if (auth.token.role === 'canteen_staff' && tokenCanteens.includes(canteenId)) {
    return auth;
  }
  throw new HttpsError('permission-denied', 'You are not assigned to manage this canteen.');
}

function normalizeName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function writeAudit(
  batch: admin.firestore.WriteBatch,
  actorUid: string,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown>,
) {
  batch.set(admin.firestore().collection('auditLogs').doc(), {
    actorUid,
    action,
    targetType,
    targetId,
    ...details,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
}

// ---------- Admin: roles & staff assignments ----------

const setUserRoleSchema = z.object({
  targetUid: z.string().min(1).max(128),
  role: z.enum(ALLOWED_ROLES),
  canteenIds: z.array(z.string().min(1).max(80)).max(20).default([]),
});

export const adminSetUserRole = onCall(async (request) => {
  const caller = requireAdmin(request);
  const parsed = setUserRoleSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid role assignment payload.');
  }

  const { targetUid, role, canteenIds } = parsed.data;
  const scopedCanteens = role === 'canteen_staff' ? Array.from(new Set(canteenIds)) : [];

  await admin.auth().setCustomUserClaims(targetUid, {
    role,
    canteenIds: scopedCanteens,
    disabled: false,
  });

  const db = admin.firestore();
  const batch = db.batch();
  batch.set(
    db.doc(`userAccess/${targetUid}`),
    {
      role,
      canteenIds: scopedCanteens,
      disabled: false,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: caller.uid,
    },
    { merge: true },
  );
  writeAudit(batch, caller.uid, 'adminSetUserRole', 'user', targetUid, {
    after: { role, canteenIds: scopedCanteens },
  });
  await batch.commit();

  return { ok: true, targetUid, role, canteenIds: scopedCanteens };
});

const assignStaffSchema = z.object({
  targetUid: z.string().min(1).max(128),
  canteenId: z.string().min(1).max(80),
  active: z.boolean(),
});

export const adminAssignCanteenStaff = onCall(async (request) => {
  const caller = requireAdmin(request);
  const parsed = assignStaffSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid staff assignment payload.');
  }

  const { targetUid, canteenId, active } = parsed.data;
  const db = admin.firestore();
  const accessRef = db.doc(`userAccess/${targetUid}`);
  const accessSnap = await accessRef.get();
  const currentData = accessSnap.data() ?? {};
  const existingCanteens = Array.isArray(currentData.canteenIds)
    ? currentData.canteenIds.filter((id): id is string => typeof id === 'string')
    : [];

  const nextCanteens = active
    ? Array.from(new Set([...existingCanteens, canteenId]))
    : existingCanteens.filter((id) => id !== canteenId);

  const nextRole =
    currentData.role === 'admin'
      ? 'admin'
      : nextCanteens.length > 0
        ? 'canteen_staff'
        : 'student';

  await admin.auth().setCustomUserClaims(targetUid, {
    role: nextRole,
    canteenIds: nextRole === 'canteen_staff' ? nextCanteens : [],
    disabled: Boolean(currentData.disabled),
  });

  const assignmentId = `${targetUid}_${canteenId}`;
  const batch = db.batch();
  batch.set(
    db.doc(`staffAssignments/${assignmentId}`),
    {
      uid: targetUid,
      canteenId,
      active,
      ...(active
        ? { createdAt: admin.firestore.FieldValue.serverTimestamp(), createdBy: caller.uid }
        : { revokedAt: admin.firestore.FieldValue.serverTimestamp(), revokedBy: caller.uid }),
    },
    { merge: true },
  );
  batch.set(
    accessRef,
    {
      role: nextRole,
      canteenIds: nextRole === 'canteen_staff' ? nextCanteens : [],
      disabled: Boolean(currentData.disabled),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedBy: caller.uid,
    },
    { merge: true },
  );
  writeAudit(batch, caller.uid, 'adminAssignCanteenStaff', 'staffAssignment', assignmentId, {
    canteenId,
    after: { role: nextRole, canteenIds: nextCanteens, active },
  });
  await batch.commit();

  return { ok: true, targetUid, canteenId, active, role: nextRole, canteenIds: nextCanteens };
});

// ---------- Admin: canteen management ----------

const upsertCanteenSchema = z.object({
  canteenId: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  locationText: z.string().trim().min(2).max(160),
  status: z.enum(CANTEEN_STATUSES).default('active'),
  sortOrder: z.number().int().min(0).max(1000).default(0),
});

export const adminUpsertCanteen = onCall(async (request) => {
  const caller = requireAdmin(request);
  const parsed = upsertCanteenSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid canteen data.');
  }

  const db = admin.firestore();
  const { canteenId, name, description, locationText, status, sortOrder } = parsed.data;
  const ref = canteenId ? db.doc(`canteens/${canteenId}`) : db.collection('canteens').doc();
  const existing = await ref.get();

  const batch = db.batch();
  batch.set(
    ref,
    {
      name,
      ...(description ? { description } : {}),
      locationText,
      status,
      sortOrder,
      ...(existing.exists ? {} : { createdAt: admin.firestore.FieldValue.serverTimestamp() }),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true },
  );
  writeAudit(batch, caller.uid, 'adminUpsertCanteen', 'canteen', ref.id, {
    canteenId: ref.id,
    after: { name, locationText, status, sortOrder },
  });
  await batch.commit();

  return { ok: true, canteenId: ref.id };
});

// ---------- Staff: menu item creation, updates & availability ----------

const upsertMenuItemSchema = z.object({
  itemId: z.string().min(1).max(128).optional(),
  canteenId: z.string().min(1).max(80),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(600).optional(),
  categoryId: z.string().trim().min(1).max(80),
  priceKobo: z.number().int().min(0).max(100_000_000),
  status: z.enum(MENU_STATUSES),
  availability: z.enum(MENU_AVAILABILITIES),
  imagePublicId: z.string().trim().max(240).optional(),
  imageUrl: z.string().url().max(500).optional(),
  thumbnailUrl: z.string().url().max(500).optional(),
});

export const staffCreateOrUpdateMenuItem = onCall(async (request) => {
  const parsed = upsertMenuItemSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid menu item payload.');
  }

  const data = parsed.data;
  const caller = requireStaffForCanteen(request, data.canteenId);

  const db = admin.firestore();
  const canteenSnap = await db.doc(`canteens/${data.canteenId}`).get();
  if (!canteenSnap.exists) {
    throw new HttpsError('not-found', 'Canteen not found.');
  }
  const canteenName = String(canteenSnap.data()?.name ?? 'Unknown canteen');

  const ref = data.itemId ? db.doc(`menuItems/${data.itemId}`) : db.collection('menuItems').doc();
  const existingSnap = await ref.get();
  if (existingSnap.exists && existingSnap.data()?.canteenId !== data.canteenId && caller.token.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Cannot move menu items across canteens.');
  }

  const prevVersion = typeof existingSnap.data()?.version === 'number' ? existingSnap.data()!.version : 0;
  const now = admin.firestore.FieldValue.serverTimestamp();

  const payload: Record<string, unknown> = {
    name: data.name,
    normalizedName: normalizeName(data.name),
    categoryId: data.categoryId,
    canteenId: data.canteenId,
    canteenNameSnapshot: canteenName,
    priceKobo: data.priceKobo,
    currency: 'NGN',
    status: data.status,
    availability: data.availability,
    lastConfirmedAt: now,
    updatedAt: now,
    updatedBy: caller.uid,
    version: prevVersion + 1,
  };

  if (data.description !== undefined) payload.description = data.description;
  if (data.imagePublicId !== undefined) payload.imagePublicId = data.imagePublicId;
  if (data.imageUrl !== undefined) payload.imageUrl = data.imageUrl;
  if (data.thumbnailUrl !== undefined) payload.thumbnailUrl = data.thumbnailUrl;
  if (!existingSnap.exists) {
    payload.createdAt = now;
    payload.createdBy = caller.uid;
  }

  const batch = db.batch();
  batch.set(ref, payload, { merge: true });
  writeAudit(batch, caller.uid, existingSnap.exists ? 'staffUpdateMenuItem' : 'staffCreateMenuItem', 'menuItem', ref.id, {
    canteenId: data.canteenId,
    after: { name: data.name, priceKobo: data.priceKobo, status: data.status, availability: data.availability },
  });
  await batch.commit();

  return { ok: true, itemId: ref.id };
});

const updateAvailabilitySchema = z.object({
  itemId: z.string().min(1).max(128),
  availability: z.enum(MENU_AVAILABILITIES),
});

export const staffUpdateAvailability = onCall(async (request) => {
  const parsed = updateAvailabilitySchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid availability update.');
  }

  const { itemId, availability } = parsed.data;
  const db = admin.firestore();
  const ref = db.doc(`menuItems/${itemId}`);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Menu item not found.');
  }

  const canteenId = String(snap.data()?.canteenId ?? '');
  const caller = requireStaffForCanteen(request, canteenId);
  const prevVersion = typeof snap.data()?.version === 'number' ? snap.data()!.version : 0;
  const now = admin.firestore.FieldValue.serverTimestamp();

  const batch = db.batch();
  batch.update(ref, {
    availability,
    lastConfirmedAt: now,
    updatedAt: now,
    updatedBy: caller.uid,
    version: prevVersion + 1,
  });
  writeAudit(batch, caller.uid, 'staffUpdateAvailability', 'menuItem', itemId, {
    canteenId,
    before: { availability: snap.data()?.availability },
    after: { availability },
  });
  await batch.commit();

  return { ok: true, itemId, availability };
});

// ---------- Cloudinary signed upload authorization ----------

const uploadSignatureSchema = z.object({
  canteenId: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  itemId: z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
});

export const getCloudinaryUploadSignature = onCall(
  { secrets: [cloudinaryApiKey, cloudinaryApiSecret] },
  async (request) => {
    const parsed = uploadSignatureSchema.safeParse(request.data);
    if (!parsed.success) {
      throw new HttpsError('invalid-argument', 'Invalid canteenId or itemId.');
    }

    const { canteenId, itemId } = parsed.data;
    requireStaffForCanteen(request, canteenId);

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `f-surf/canteens/${canteenId}/menu/${itemId}`;
    const allowedFormats = 'webp,jpeg,png';
    const paramsToSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}`;
    const signature = createHash('sha1')
      .update(`${paramsToSign}${cloudinaryApiSecret.value()}`)
      .digest('hex');

    return {
      timestamp,
      folder,
      allowedFormats,
      apiKey: cloudinaryApiKey.value(),
      signature,
    };
  },
);

// ---------- Ratings (transactional, idempotent create / change / remove) ----------

const submitRatingSchema = z.object({
  itemId: z.string().min(1).max(128),
  vote: z.enum(['up', 'down']).nullable(),
});

export const submitFoodRating = onCall(async (request) => {
  const caller = requireActiveAuth(request);
  const parsed = submitRatingSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid rating payload.');
  }

  const { itemId, vote } = parsed.data;
  const db = admin.firestore();
  const itemRef = db.doc(`menuItems/${itemId}`);
  const voteRef = db.doc(`menuItems/${itemId}/ratings/${caller.uid}`);

  const result = await db.runTransaction(async (tx) => {
    const [itemSnap, voteSnap] = await Promise.all([tx.get(itemRef), tx.get(voteRef)]);
    if (!itemSnap.exists) {
      throw new HttpsError('not-found', 'Menu item not found.');
    }

    const itemData = itemSnap.data() ?? {};
    if (itemData.status !== 'published') {
      throw new HttpsError('failed-precondition', 'Only published meals can be rated.');
    }

    const canteenId = String(itemData.canteenId ?? '');
    const tokenCanteens = Array.isArray(caller.token.canteenIds) ? caller.token.canteenIds : [];
    if (caller.token.role === 'canteen_staff' && tokenCanteens.includes(canteenId)) {
      throw new HttpsError('permission-denied', 'Staff cannot rate items from their own canteen.');
    }

    const prevVote = voteSnap.exists ? (voteSnap.data()?.vote as 'up' | 'down' | undefined) ?? null : null;
    const prevSummary = (itemData.ratingSummary ?? {}) as {
      positiveCount?: number;
      negativeCount?: number;
      totalCount?: number;
    };

    let positiveCount = prevSummary.positiveCount ?? 0;
    let negativeCount = prevSummary.negativeCount ?? 0;

    // Idempotent no-op if vote did not change
    if (prevVote !== vote) {
      if (prevVote === 'up') positiveCount = Math.max(0, positiveCount - 1);
      if (prevVote === 'down') negativeCount = Math.max(0, negativeCount - 1);
      if (vote === 'up') positiveCount += 1;
      if (vote === 'down') negativeCount += 1;

      const now = admin.firestore.FieldValue.serverTimestamp();
      if (vote === null) {
        if (voteSnap.exists) tx.delete(voteRef);
      } else {
        tx.set(
          voteRef,
          {
            vote,
            updatedAt: now,
            ...(voteSnap.exists ? {} : { createdAt: now }),
          },
          { merge: true },
        );
      }

      const totalCount = positiveCount + negativeCount;
      tx.update(itemRef, {
        ratingSummary: {
          positiveCount,
          negativeCount,
          totalCount,
          updatedAt: now,
        },
      });
    }

    return {
      ok: true,
      itemId,
      userVote: vote,
      ratingSummary: {
        positiveCount,
        negativeCount,
        totalCount: positiveCount + negativeCount,
      },
    };
  });

  return result;
});

// ---------- Listing reports & moderation ----------

const REPORT_REASONS = [
  'wrong_price',
  'not_available',
  'wrong_canteen',
  'inappropriate',
  'safety_concern',
  'other',
] as const;

const submitReportSchema = z.object({
  itemId: z.string().min(1).max(128),
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(1000).optional(),
});

export const submitListingReport = onCall(async (request) => {
  const caller = requireActiveAuth(request);
  const parsed = submitReportSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid report payload.');
  }

  const { itemId, reason, note } = parsed.data;
  const db = admin.firestore();
  const itemSnap = await db.doc(`menuItems/${itemId}`).get();
  if (!itemSnap.exists) {
    throw new HttpsError('not-found', 'Menu item not found.');
  }

  const canteenId = String(itemSnap.data()?.canteenId ?? '');
  const initialStatus = reason === 'safety_concern' ? 'escalated' : 'open';
  const ref = db.collection('listingReports').doc();

  await ref.set({
    itemId,
    canteenId,
    reporterUid: caller.uid,
    reason,
    ...(note ? { note } : {}),
    status: initialStatus,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { ok: true, reportId: ref.id, status: initialStatus };
});

const resolveReportSchema = z.object({
  reportId: z.string().min(1).max(128),
  status: z.enum(['under_review', 'resolved', 'dismissed', 'escalated']),
});

export const adminResolveReport = onCall(async (request) => {
  const caller = requireAdmin(request);
  const parsed = resolveReportSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid moderation decision.');
  }

  const { reportId, status } = parsed.data;
  const db = admin.firestore();
  const ref = db.doc(`listingReports/${reportId}`);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Report not found.');
  }

  const batch = db.batch();
  const isTerminal = status === 'resolved' || status === 'dismissed';
  batch.update(ref, {
    status,
    ...(isTerminal
      ? {
          resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
          resolvedBy: caller.uid,
        }
      : {}),
  });
  writeAudit(batch, caller.uid, 'adminResolveReport', 'listingReport', reportId, {
    canteenId: snap.data()?.canteenId,
    before: { status: snap.data()?.status },
    after: { status },
  });
  await batch.commit();

  return { ok: true, reportId, status };
});
