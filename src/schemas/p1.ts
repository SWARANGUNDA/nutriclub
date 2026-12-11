import { z } from 'zod';

export const customerCreateSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required'),
  email: z.string().trim().email('Valid email required'),
  phone: z.string().trim().min(10, 'Valid phone required'),
  preferredLanguage: z.enum(['en', 'te', 'hi']),
  gender: z.enum(['female', 'male', 'other', 'prefer_not_to_say']),
  birthYear: z.coerce.number().int().min(1920).max(2008),
  heightCm: z.coerce.number().min(100).max(240),
  wellnessGoal: z.enum([
    'fat_loss',
    'muscle_gain',
    'weight_maintenance',
    'energy_wellness',
    'general_wellness',
  ]),
  dietaryPreference: z.string().trim().min(2),
  assignedCoachId: z.string().optional(),
});

export const membershipPlanSchema = z.object({
  name: z.string().trim().min(2),
  planType: z.enum(['trial', 'monthly', 'custom']),
  priceRupees: z.coerce.number().min(0).max(500000),
  durationDays: z.coerce.number().int().min(1).max(365),
  f1Servings: z.coerce.number().int().min(0).max(365),
  afreshServings: z.coerce.number().int().min(0).max(365),
  allowCarryForward: z.boolean().default(false),
});

export const bodyReportSchema = z.object({
  customerId: z.string().min(1, 'Customer required'),
  reportType: z.enum(['initial', 'day4', 'weekly', 'monthly', 'adhoc']),
  deviceModel: z.string().trim().min(2).default('Omron HBF-375'),
  weightKg: z.coerce.number().min(25).max(300),
  heightCm: z.coerce.number().min(100).max(240),
  bodyFatPct: z.coerce.number().min(3).max(70),
  visceralFat: z.coerce.number().min(1).max(50),
  subcutaneousFatPct: z.coerce.number().min(2).max(65),
  bmrKcal: z.coerce.number().int().min(500).max(5000),
  metabolicAge: z.coerce.number().int().min(12).max(110),
  skeletalMusclePct: z.coerce.number().min(10).max(70),
});

export const saleCreateSchema = z.object({
  customerId: z.string().optional(),
  saleType: z.enum(['membership', 'product']),
  itemLabel: z.string().trim().min(2),
  quantity: z.coerce.number().int().min(1).max(50),
  unitPriceRupees: z.coerce.number().min(0),
  discountRupees: z.coerce.number().min(0).default(0),
  paymentMethod: z.enum(['cash', 'upi_manual']),
  upiReference: z.string().trim().optional(),
});

export const expenseCreateSchema = z.object({
  category: z.string().trim().min(2),
  description: z.string().trim().min(3),
  amountRupees: z.coerce.number().positive(),
  incurredOn: z.string().min(8),
});

export type CustomerCreateInput = z.infer<typeof customerCreateSchema>;
export type MembershipPlanInput = z.infer<typeof membershipPlanSchema>;
export type BodyReportInput = z.infer<typeof bodyReportSchema>;
export type SaleCreateInput = z.infer<typeof saleCreateSchema>;
export type ExpenseCreateInput = z.infer<typeof expenseCreateSchema>;
