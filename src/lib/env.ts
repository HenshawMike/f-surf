import { z } from 'zod';

const envSchema = z.object({
  VITE_FIREBASE_API_KEY: z.string().min(1, 'Missing VITE_FIREBASE_API_KEY'),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().min(1, 'Missing VITE_FIREBASE_AUTH_DOMAIN'),
  VITE_FIREBASE_PROJECT_ID: z.string().min(1, 'Missing VITE_FIREBASE_PROJECT_ID'),
  VITE_FIREBASE_STORAGE_BUCKET: z.string().min(1, 'Missing VITE_FIREBASE_STORAGE_BUCKET').optional(),
  VITE_FIREBASE_MESSAGING_SENDER_ID: z.string().min(1, 'Missing VITE_FIREBASE_MESSAGING_SENDER_ID'),
  VITE_FIREBASE_APP_ID: z.string().min(1, 'Missing VITE_FIREBASE_APP_ID'),
  VITE_FIREBASE_MEASUREMENT_ID: z.string().optional(),
  VITE_CLOUDINARY_CLOUD_NAME: z.string().min(1, 'Missing VITE_CLOUDINARY_CLOUD_NAME'),
  VITE_USE_FIREBASE_EMULATORS: z.enum(['true', 'false']).optional(),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const missing = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
  throw new Error(`Invalid environment configuration: ${missing}. Check your .env file against .env.example.`);
}

export const env = parsed.data;
