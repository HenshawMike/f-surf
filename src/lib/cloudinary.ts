import { env } from './env';

export interface CloudinaryTransformOptions {
  width?: number;
  height?: number;
  crop?: 'fill' | 'limit';
}

export function buildCloudinaryUrl(
  publicId: string | undefined,
  options: CloudinaryTransformOptions = {},
): string | null {
  if (!publicId) return null;
  const { width = 640, height, crop = 'fill' } = options;
  const transforms = [`f_auto`, `q_auto`, `c_${crop}`, `w_${width}`];
  if (height) {
    transforms.push(`h_${height}`);
  }
  const cleanId = publicId.replace(/^\/+/, '');
  return `https://res.cloudinary.com/${env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload/${transforms.join(',')}/${cleanId}`;
}

export function getFeedImageUrl(item: {
  thumbnailUrl?: string;
  imageUrl?: string;
  imagePublicId?: string;
}): string | null {
  if (item.imagePublicId) {
    return buildCloudinaryUrl(item.imagePublicId, { width: 720, height: 480, crop: 'fill' });
  }
  return item.thumbnailUrl ?? item.imageUrl ?? null;
}

export function getDetailImageUrl(item: {
  imageUrl?: string;
  thumbnailUrl?: string;
  imagePublicId?: string;
}): string | null {
  if (item.imagePublicId) {
    return buildCloudinaryUrl(item.imagePublicId, { width: 1200, crop: 'limit' });
  }
  return item.imageUrl ?? item.thumbnailUrl ?? null;
}
