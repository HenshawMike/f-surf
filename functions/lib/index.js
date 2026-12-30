"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminResolveReport = exports.submitListingReport = exports.submitFoodRating = exports.getCloudinaryUploadSignature = exports.staffUpdateAvailability = exports.staffCreateOrUpdateMenuItem = exports.adminUpsertCanteen = exports.adminAssignCanteenStaff = exports.adminSetUserRole = void 0;
const node_crypto_1 = require("node:crypto");
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
const zod_1 = require("zod");
admin.initializeApp();
const cloudinaryApiKey = (0, params_1.defineSecret)('CLOUDINARY_API_KEY');
const cloudinaryApiSecret = (0, params_1.defineSecret)('CLOUDINARY_API_SECRET');
const ALLOWED_ROLES = ['student', 'lecturer', 'canteen_staff', 'admin'];
const MENU_STATUSES = ['draft', 'published', 'archived'];
const MENU_AVAILABILITIES = ['available', 'sold_out', 'temporarily_unavailable'];
const CANTEEN_STATUSES = ['active', 'temporarily_closed', 'inactive'];
function requireActiveAuth(request) {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Sign in is required.');
    }
    if (request.auth.token.disabled === true) {
        throw new https_1.HttpsError('permission-denied', 'Account is disabled.');
    }
    return request.auth;
}
function requireAdmin(request) {
    const auth = requireActiveAuth(request);
    if (auth.token.role !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Admin privileges are required.');
    }
    return auth;
}
function requireStaffForCanteen(request, canteenId) {
    const auth = requireActiveAuth(request);
    if (auth.token.role === 'admin') {
        return auth;
    }
    const tokenCanteens = Array.isArray(auth.token.canteenIds) ? auth.token.canteenIds : [];
    if (auth.token.role === 'canteen_staff' && tokenCanteens.includes(canteenId)) {
        return auth;
    }
    throw new https_1.HttpsError('permission-denied', 'You are not assigned to manage this canteen.');
}
function normalizeName(raw) {
    return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}
function writeAudit(batch, actorUid, action, targetType, targetId, details) {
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
const setUserRoleSchema = zod_1.z.object({
    targetUid: zod_1.z.string().min(1).max(128),
    role: zod_1.z.enum(ALLOWED_ROLES),
    canteenIds: zod_1.z.array(zod_1.z.string().min(1).max(80)).max(20).default([]),
});
exports.adminSetUserRole = (0, https_1.onCall)(async (request) => {
    const caller = requireAdmin(request);
    const parsed = setUserRoleSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid role assignment payload.');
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
    batch.set(db.doc(`userAccess/${targetUid}`), {
        role,
        canteenIds: scopedCanteens,
        disabled: false,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: caller.uid,
    }, { merge: true });
    writeAudit(batch, caller.uid, 'adminSetUserRole', 'user', targetUid, {
        after: { role, canteenIds: scopedCanteens },
    });
    await batch.commit();
    return { ok: true, targetUid, role, canteenIds: scopedCanteens };
});
const assignStaffSchema = zod_1.z.object({
    targetUid: zod_1.z.string().min(1).max(128),
    canteenId: zod_1.z.string().min(1).max(80),
    active: zod_1.z.boolean(),
});
exports.adminAssignCanteenStaff = (0, https_1.onCall)(async (request) => {
    const caller = requireAdmin(request);
    const parsed = assignStaffSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid staff assignment payload.');
    }
    const { targetUid, canteenId, active } = parsed.data;
    const db = admin.firestore();
    const accessRef = db.doc(`userAccess/${targetUid}`);
    const accessSnap = await accessRef.get();
    const currentData = accessSnap.data() ?? {};
    const existingCanteens = Array.isArray(currentData.canteenIds)
        ? currentData.canteenIds.filter((id) => typeof id === 'string')
        : [];
    const nextCanteens = active
        ? Array.from(new Set([...existingCanteens, canteenId]))
        : existingCanteens.filter((id) => id !== canteenId);
    const nextRole = currentData.role === 'admin'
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
    batch.set(db.doc(`staffAssignments/${assignmentId}`), {
        uid: targetUid,
        canteenId,
        active,
        ...(active
            ? { createdAt: admin.firestore.FieldValue.serverTimestamp(), createdBy: caller.uid }
            : { revokedAt: admin.firestore.FieldValue.serverTimestamp(), revokedBy: caller.uid }),
    }, { merge: true });
    batch.set(accessRef, {
        role: nextRole,
        canteenIds: nextRole === 'canteen_staff' ? nextCanteens : [],
        disabled: Boolean(currentData.disabled),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: caller.uid,
    }, { merge: true });
    writeAudit(batch, caller.uid, 'adminAssignCanteenStaff', 'staffAssignment', assignmentId, {
        canteenId,
        after: { role: nextRole, canteenIds: nextCanteens, active },
    });
    await batch.commit();
    return { ok: true, targetUid, canteenId, active, role: nextRole, canteenIds: nextCanteens };
});
// ---------- Admin: canteen management ----------
const upsertCanteenSchema = zod_1.z.object({
    canteenId: zod_1.z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/).optional(),
    name: zod_1.z.string().trim().min(2).max(100),
    description: zod_1.z.string().trim().max(500).optional(),
    locationText: zod_1.z.string().trim().min(2).max(160),
    status: zod_1.z.enum(CANTEEN_STATUSES).default('active'),
    sortOrder: zod_1.z.number().int().min(0).max(1000).default(0),
});
exports.adminUpsertCanteen = (0, https_1.onCall)(async (request) => {
    const caller = requireAdmin(request);
    const parsed = upsertCanteenSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid canteen data.');
    }
    const db = admin.firestore();
    const { canteenId, name, description, locationText, status, sortOrder } = parsed.data;
    const ref = canteenId ? db.doc(`canteens/${canteenId}`) : db.collection('canteens').doc();
    const existing = await ref.get();
    const batch = db.batch();
    batch.set(ref, {
        name,
        ...(description ? { description } : {}),
        locationText,
        status,
        sortOrder,
        ...(existing.exists ? {} : { createdAt: admin.firestore.FieldValue.serverTimestamp() }),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
    writeAudit(batch, caller.uid, 'adminUpsertCanteen', 'canteen', ref.id, {
        canteenId: ref.id,
        after: { name, locationText, status, sortOrder },
    });
    await batch.commit();
    return { ok: true, canteenId: ref.id };
});
// ---------- Staff: menu item creation, updates & availability ----------
const upsertMenuItemSchema = zod_1.z.object({
    itemId: zod_1.z.string().min(1).max(128).optional(),
    canteenId: zod_1.z.string().min(1).max(80),
    name: zod_1.z.string().trim().min(2).max(100),
    description: zod_1.z.string().trim().max(600).optional(),
    categoryId: zod_1.z.string().trim().min(1).max(80),
    priceKobo: zod_1.z.number().int().min(0).max(100_000_000),
    status: zod_1.z.enum(MENU_STATUSES),
    availability: zod_1.z.enum(MENU_AVAILABILITIES),
    imagePublicId: zod_1.z.string().trim().max(240).optional(),
    imageUrl: zod_1.z.string().url().max(500).optional(),
    thumbnailUrl: zod_1.z.string().url().max(500).optional(),
});
exports.staffCreateOrUpdateMenuItem = (0, https_1.onCall)(async (request) => {
    const parsed = upsertMenuItemSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid menu item payload.');
    }
    const data = parsed.data;
    const caller = requireStaffForCanteen(request, data.canteenId);
    const db = admin.firestore();
    const canteenSnap = await db.doc(`canteens/${data.canteenId}`).get();
    if (!canteenSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Canteen not found.');
    }
    const canteenName = String(canteenSnap.data()?.name ?? 'Unknown canteen');
    const ref = data.itemId ? db.doc(`menuItems/${data.itemId}`) : db.collection('menuItems').doc();
    const existingSnap = await ref.get();
    if (existingSnap.exists && existingSnap.data()?.canteenId !== data.canteenId && caller.token.role !== 'admin') {
        throw new https_1.HttpsError('permission-denied', 'Cannot move menu items across canteens.');
    }
    const prevVersion = typeof existingSnap.data()?.version === 'number' ? existingSnap.data().version : 0;
    const now = admin.firestore.FieldValue.serverTimestamp();
    const payload = {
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
    if (data.description !== undefined)
        payload.description = data.description;
    if (data.imagePublicId !== undefined)
        payload.imagePublicId = data.imagePublicId;
    if (data.imageUrl !== undefined)
        payload.imageUrl = data.imageUrl;
    if (data.thumbnailUrl !== undefined)
        payload.thumbnailUrl = data.thumbnailUrl;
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
const updateAvailabilitySchema = zod_1.z.object({
    itemId: zod_1.z.string().min(1).max(128),
    availability: zod_1.z.enum(MENU_AVAILABILITIES),
});
exports.staffUpdateAvailability = (0, https_1.onCall)(async (request) => {
    const parsed = updateAvailabilitySchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid availability update.');
    }
    const { itemId, availability } = parsed.data;
    const db = admin.firestore();
    const ref = db.doc(`menuItems/${itemId}`);
    const snap = await ref.get();
    if (!snap.exists) {
        throw new https_1.HttpsError('not-found', 'Menu item not found.');
    }
    const canteenId = String(snap.data()?.canteenId ?? '');
    const caller = requireStaffForCanteen(request, canteenId);
    const prevVersion = typeof snap.data()?.version === 'number' ? snap.data().version : 0;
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
const uploadSignatureSchema = zod_1.z.object({
    canteenId: zod_1.z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
    itemId: zod_1.z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/),
});
exports.getCloudinaryUploadSignature = (0, https_1.onCall)({ secrets: [cloudinaryApiKey, cloudinaryApiSecret] }, async (request) => {
    const parsed = uploadSignatureSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid canteenId or itemId.');
    }
    const { canteenId, itemId } = parsed.data;
    requireStaffForCanteen(request, canteenId);
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `f-surf/canteens/${canteenId}/menu/${itemId}`;
    const allowedFormats = 'webp,jpeg,png';
    const paramsToSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}`;
    const signature = (0, node_crypto_1.createHash)('sha1')
        .update(`${paramsToSign}${cloudinaryApiSecret.value()}`)
        .digest('hex');
    return {
        timestamp,
        folder,
        allowedFormats,
        apiKey: cloudinaryApiKey.value(),
        signature,
    };
});
// ---------- Ratings (transactional, idempotent create / change / remove) ----------
const submitRatingSchema = zod_1.z.object({
    itemId: zod_1.z.string().min(1).max(128),
    vote: zod_1.z.enum(['up', 'down']).nullable(),
});
exports.submitFoodRating = (0, https_1.onCall)(async (request) => {
    const caller = requireActiveAuth(request);
    const parsed = submitRatingSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid rating payload.');
    }
    const { itemId, vote } = parsed.data;
    const db = admin.firestore();
    const itemRef = db.doc(`menuItems/${itemId}`);
    const voteRef = db.doc(`menuItems/${itemId}/ratings/${caller.uid}`);
    const result = await db.runTransaction(async (tx) => {
        const [itemSnap, voteSnap] = await Promise.all([tx.get(itemRef), tx.get(voteRef)]);
        if (!itemSnap.exists) {
            throw new https_1.HttpsError('not-found', 'Menu item not found.');
        }
        const itemData = itemSnap.data() ?? {};
        if (itemData.status !== 'published') {
            throw new https_1.HttpsError('failed-precondition', 'Only published meals can be rated.');
        }
        const canteenId = String(itemData.canteenId ?? '');
        const tokenCanteens = Array.isArray(caller.token.canteenIds) ? caller.token.canteenIds : [];
        if (caller.token.role === 'canteen_staff' && tokenCanteens.includes(canteenId)) {
            throw new https_1.HttpsError('permission-denied', 'Staff cannot rate items from their own canteen.');
        }
        const prevVote = voteSnap.exists ? voteSnap.data()?.vote ?? null : null;
        const prevSummary = (itemData.ratingSummary ?? {});
        let positiveCount = prevSummary.positiveCount ?? 0;
        let negativeCount = prevSummary.negativeCount ?? 0;
        // Idempotent no-op if vote did not change
        if (prevVote !== vote) {
            if (prevVote === 'up')
                positiveCount = Math.max(0, positiveCount - 1);
            if (prevVote === 'down')
                negativeCount = Math.max(0, negativeCount - 1);
            if (vote === 'up')
                positiveCount += 1;
            if (vote === 'down')
                negativeCount += 1;
            const now = admin.firestore.FieldValue.serverTimestamp();
            if (vote === null) {
                if (voteSnap.exists)
                    tx.delete(voteRef);
            }
            else {
                tx.set(voteRef, {
                    vote,
                    updatedAt: now,
                    ...(voteSnap.exists ? {} : { createdAt: now }),
                }, { merge: true });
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
];
const submitReportSchema = zod_1.z.object({
    itemId: zod_1.z.string().min(1).max(128),
    reason: zod_1.z.enum(REPORT_REASONS),
    note: zod_1.z.string().trim().max(1000).optional(),
});
exports.submitListingReport = (0, https_1.onCall)(async (request) => {
    const caller = requireActiveAuth(request);
    const parsed = submitReportSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid report payload.');
    }
    const { itemId, reason, note } = parsed.data;
    const db = admin.firestore();
    const itemSnap = await db.doc(`menuItems/${itemId}`).get();
    if (!itemSnap.exists) {
        throw new https_1.HttpsError('not-found', 'Menu item not found.');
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
const resolveReportSchema = zod_1.z.object({
    reportId: zod_1.z.string().min(1).max(128),
    status: zod_1.z.enum(['under_review', 'resolved', 'dismissed', 'escalated']),
});
exports.adminResolveReport = (0, https_1.onCall)(async (request) => {
    const caller = requireAdmin(request);
    const parsed = resolveReportSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid moderation decision.');
    }
    const { reportId, status } = parsed.data;
    const db = admin.firestore();
    const ref = db.doc(`listingReports/${reportId}`);
    const snap = await ref.get();
    if (!snap.exists) {
        throw new https_1.HttpsError('not-found', 'Report not found.');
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
//# sourceMappingURL=index.js.map