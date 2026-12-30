import { z } from 'zod';
import type { UserProfile } from '../types/domain';

export const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const createAccountSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(8, 'Use at least 8 characters for your password.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export function normalizePhoneNumber(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) return undefined;
  return cleaned;
}

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(20, 'Phone number is too long.')
  .refine(
    (val) => {
      if (!val) return true;
      const cleaned = val.replace(/[\s\-()]/g, '');
      return /^\+?[0-9]{7,15}$/.test(cleaned);
    },
    { message: 'Enter a valid phone number or leave it blank.' },
  )
  .optional()
  .or(z.literal(''));

export const profileSetupSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.').max(100, 'Full name is too long.'),
    accountType: z.enum(['student', 'lecturer']),
    departmentId: z.string().trim().min(1, 'Select your department.').max(80),
    level: z.string().trim().max(20).optional().or(z.literal('')),
    phoneNumber: optionalPhoneSchema,
  })
  .superRefine((data, ctx) => {
    if (data.accountType === 'student' && (!data.level || data.level.trim().length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select your current level.',
        path: ['level'],
      });
    }
  });

export type ProfileSetupInput = z.infer<typeof profileSetupSchema>;

export const profileUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.').max(100, 'Full name is too long.'),
    departmentId: z.string().trim().min(1, 'Select your department.').max(80),
    level: z.string().trim().max(20).optional().or(z.literal('')),
    phoneNumber: optionalPhoneSchema,
  });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export function isProfileComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;
  if (!profile.profileCompleted) return false;
  if (!profile.fullName || profile.fullName.trim().length < 2) return false;
  if (profile.accountType === 'student' && !profile.level) return false;
  return true;
}
