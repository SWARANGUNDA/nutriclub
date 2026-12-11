import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerCustomerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9\s-]{10,15}$/, 'Enter a valid 10–15 digit phone number'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  clubId: z.string().min(1, 'Select a nutrition club'),
  preferredLanguage: z.enum(['en', 'te', 'hi']),
  acceptNecessary: z.literal(true, {
    errorMap: () => ({ message: 'Necessary service & privacy consent is required to register' }),
  }),
});

export const clubOnboardingSchema = z.object({
  name: z.string().trim().min(3, 'Club name must be at least 3 characters').max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .min(3),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  contactEmail: z.string().trim().email('Valid contact email required'),
  contactPhone: z.string().trim().min(10, 'Valid contact phone required'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z.string().trim().min(10, 'Valid phone number required').max(16),
  preferredLanguage: z.enum(['en', 'te', 'hi']),
});

export const dataRequestSchema = z.object({
  requestType: z.enum(['export', 'deletion', 'correction']),
  reason: z.string().trim().min(5, 'Please provide a brief reason (min 5 characters)').max(500),
});

export const supportTicketSchema = z.object({
  category: z.enum(['privacy_grievance', 'billing', 'technical', 'general']),
  priority: z.enum(['low', 'normal', 'high']),
  subject: z.string().trim().min(4, 'Subject must be at least 4 characters').max(140),
  message: z.string().trim().min(10, 'Please describe the issue in at least 10 characters').max(2000),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterCustomerInput = z.infer<typeof registerCustomerSchema>;
export type ClubOnboardingInput = z.infer<typeof clubOnboardingSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type DataRequestInput = z.infer<typeof dataRequestSchema>;
export type SupportTicketInput = z.infer<typeof supportTicketSchema>;
