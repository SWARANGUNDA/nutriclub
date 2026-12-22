import { z } from 'zod';

export const createServingOrderSchema = z.object({
  customerId: z.string().optional(),
  guestName: z.string().max(80).optional(),
  orderType: z.enum(['dine_in', 'takeaway', 'guest', 'pre_arrival']),
  sessionSlot: z.enum(['morning', 'evening']),
  f1Servings: z.coerce.number().int().min(0).max(5),
  afreshServings: z.coerce.number().int().min(0).max(5),
  shakeFlavour: z.string().max(60),
  afreshFlavour: z.string().max(60),
  specialInstructions: z.string().max(240).optional(),
}).refine((v) => v.f1Servings + v.afreshServings > 0, {
  message: 'Select at least 1 Shake or Afresh serving.',
  path: ['f1Servings'],
});

export type CreateServingOrderInput = z.infer<typeof createServingOrderSchema>;

export const partialPaymentSchema = z.object({
  amountRupees: z.coerce.number().positive('Amount must be greater than ₹0'),
  method: z.enum(['cash', 'upi_manual', 'bank_transfer']),
  referenceNo: z.string().max(80).optional(),
});

export type PartialPaymentInput = z.infer<typeof partialPaymentSchema>;
