import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { buildCloudinaryUrl } from '../lib/cloudinary';
import { env } from '../lib/env';
import { db, functions } from '../lib/firebase';
import type { MenuItem } from '../types/domain';

const ALLOWED_IMAGE_TYPES = ['image/webp', 'image/jpeg', 'image/png'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface UpsertMenuItemPayload {
  itemId?: string;
  canteenId: string;
  name: string;
  description?: string;
  categoryId: string;
  priceKobo: number;
  status: MenuItem['status'];
  availability: MenuItem['availability'];
  imagePublicId?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
}

interface CloudinarySignatureResponse {
  timestamp: number;
  folder: string;
  allowedFormats: string;
  apiKey: string;
  signature: string;
}

export interface UploadedImageResult {
  imagePublicId: string;
  imageUrl: string;
  thumbnailUrl: string;
}

export async function fetchStaffMenuItems(canteenId: string, pageSize = 50): Promise<MenuItem[]> {
  const q = query(
    collection(db, 'menuItems'),
    where('canteenId', '==', canteenId),
    orderBy('updatedAt', 'desc'),
    limit(pageSize),
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((snap) => ({
    ...(snap.data() as Omit<MenuItem, 'id'>),
    id: snap.id,
  }));
}

export async function saveMenuItem(payload: UpsertMenuItemPayload): Promise<{ ok: boolean; itemId: string }> {
  const callable = httpsCallable<UpsertMenuItemPayload, { ok: boolean; itemId: string }>(
    functions,
    'staffCreateOrUpdateMenuItem',
  );
  const result = await callable(payload);
  return result.data;
}

export async function updateMenuAvailability(
  itemId: string,
  availability: MenuItem['availability'],
): Promise<{ ok: boolean; itemId: string; availability: MenuItem['availability'] }> {
  const callable = httpsCallable<
    { itemId: string; availability: MenuItem['availability'] },
    { ok: boolean; itemId: string; availability: MenuItem['availability'] }
  >(functions, 'staffUpdateAvailability');
  const result = await callable({ itemId, availability });
  return result.data;
}

export async function uploadMenuImageToCloudinary(
  file: File,
  canteenId: string,
  itemId: string,
): Promise<UploadedImageResult> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only WebP, JPEG, or PNG images are allowed.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }

  const getSignature = httpsCallable<
    { canteenId: string; itemId: string },
    CloudinarySignatureResponse
  >(functions, 'getCloudinaryUploadSignature');

  const sigRes = await getSignature({ canteenId, itemId });
  const { apiKey, timestamp, folder, allowedFormats, signature } = sigRes.data;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('allowed_formats', allowedFormats);
  formData.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: 'POST', body: formData },
  );

  if (!response.ok) {
    throw new Error('Cloudinary upload failed. Please try again.');
  }

  const json = (await response.json()) as { public_id: string; secure_url: string };
  const imagePublicId = json.public_id;
  return {
    imagePublicId,
    imageUrl: json.secure_url,
    thumbnailUrl: buildCloudinaryUrl(imagePublicId, { width: 720, height: 480, crop: 'fill' }) ?? json.secure_url,
  };
}
