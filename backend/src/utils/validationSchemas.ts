import { z } from 'zod';

// Shared components
const emailSchema = z.string({ required_error: 'Email is required' })
  .email('Invalid email address format');

const nameSchema = z.string({ required_error: 'Name is required' })
  .min(20, 'Name must be at least 20 characters long')
  .max(60, 'Name cannot exceed 60 characters');

const addressSchema = z.string({ required_error: 'Address is required' })
  .max(400, 'Address cannot exceed 400 characters');

const passwordSchema = z.string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .max(16, 'Password cannot exceed 16 characters')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[^a-zA-Z0-9]/, 'Password must include at least one special character');

// Schemas
export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ required_error: 'Password is required' }),
});

export const changePasswordSchema = z.object({
  password: passwordSchema,
});

export const adminAddUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  address: addressSchema,
  role: z.enum(['admin', 'user', 'owner'], { required_error: 'Role is required' }),
  password: passwordSchema,
});

export const adminAddStoreSchema = z.object({
  name: z.string({ required_error: 'Store name is required' }).min(1).max(100),
  email: emailSchema,
  address: addressSchema,
  ownerId: z.preprocess((val) => (val === '' || val === null || val === undefined ? null : Number(val)), z.number().nullable().optional()),
});

export const submitRatingSchema = z.object({
  storeId: z.number({ required_error: 'Store ID is required' }).int(),
  rating: z.number({ required_error: 'Rating is required' }).int().min(1).max(5),
});

export const paginationQuerySchema = z.object({
  page: z.preprocess((val) => (val ? Number(val) : 1), z.number().int().min(1).default(1)),
  limit: z.preprocess((val) => (val ? Number(val) : 10), z.number().int().min(1).max(100).default(10)),
  sortBy: z.string().optional().default('name'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
  search: z.string().optional().default(''),
});
