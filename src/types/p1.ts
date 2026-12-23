export type WellnessGoal =
  | 'fat_loss'
  | 'muscle_gain'
  | 'weight_maintenance'
  | 'energy_wellness'
  | 'general_wellness';

export type CustomerStatus = 'lead' | 'trial' | 'active' | 'inactive';
export type ReportType = 'initial' | 'day4' | 'weekly' | 'monthly' | 'adhoc';

export interface CustomerRecord {
  id: string;
  clubId: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: 'en' | 'te' | 'hi';
  customerCode: string;
  assignedCoachId: string | null;
  gender: 'female' | 'male' | 'other' | 'prefer_not_to_say';
  birthYear: number;
  heightCm: number;
  wellnessGoal: WellnessGoal;
  dietaryPreference: string;
  allergies: string[];
  medicalFlags: string[];
  status: CustomerStatus;
  nextCheckupDate: string | null;
}

export interface CoachRecord {
  id: string;
  clubId: string;
  userId: string;
  fullName: string;
  email: string;
  coachCode: string;
  uplineCoachId: string | null;
  hierarchyLevel: number;
  canRecordAttendance: boolean;
  canAddReports: boolean;
  status: 'active' | 'inactive';
}

export interface MembershipPlan {
  id: string;
  clubId: string;
  name: string;
  planType: 'trial' | 'monthly' | 'daily_combo' | 'custom';
  pricePaise: number;
  durationDays: number;
  f1Servings: number;
  afreshServings: number;
  allowCarryForward: boolean;
  isActive: boolean;
}

export interface MembershipRecord {
  id: string;
  clubId: string;
  customerId: string;
  planId: string;
  planName: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  startsOn: string;
  endsOn: string;
  f1Total: number;
  f1Remaining: number;
  afreshTotal: number;
  afreshRemaining: number;
  paymentStatus: 'pending' | 'paid' | 'refunded';
}

export interface AttendanceRecord {
  id: string;
  clubId: string;
  customerId: string;
  membershipId: string;
  checkInDate: string;
  checkedInAt: string;
  method: 'qr' | 'manual';
  recordedBy: string;
  status: 'present' | 'corrected' | 'voided';
  f1Deducted: number;
  afreshDeducted: number;
  notes: string;
}

export interface BodyMeasurements {
  weightKg: number;
  heightCm: number;
  bmi: number;
  bodyFatPct: number;
  visceralFat: number;
  subcutaneousFatPct: number;
  bmrKcal: number;
  metabolicAge: number;
  skeletalMusclePct: number;
}

export interface BodyReportRevision {
  id: string;
  editedBy: string;
  editedAt: string;
  reason: string;
  previousValues: BodyMeasurements;
  newValues: BodyMeasurements;
}

export interface BodyReport {
  id: string;
  clubId: string;
  customerId: string;
  measuredAt: string;
  reportType: ReportType;
  source: 'manual' | 'ocr_confirmed';
  deviceModel: string;
  recordedBy: string;
  validationStatus: 'draft' | 'confirmed';
  measurements: BodyMeasurements;
  revisions: BodyReportRevision[];
}

export interface ProductItem {
  id: string;
  clubId: string;
  sku: string;
  category: string;
  name: string;
  description: string;
  imageUrl: string;
  mrpPaise: number;
  ingredientsText: string;
  nutritionPerServing: Record<string, string>;
  usageInstructions: string;
  allergensText: string;
  isVerified: boolean;
  isAvailable: boolean;
}

export interface ProductBatch {
  id: string;
  clubId: string;
  productId: string;
  batchCode: string;
  expiryDate: string;
  quantityOnHand: number;
  lowStockThreshold: number;
  unitCostPaise: number;
}

export interface InventoryTransaction {
  id: string;
  clubId: string;
  productId: string;
  batchId: string;
  txType: 'addition' | 'deduction' | 'adjustment' | 'expiry_writeoff';
  quantityDelta: number;
  reason: string;
  createdAt: string;
}

export interface SaleRecord {
  id: string;
  clubId: string;
  customerId: string | null;
  customerName: string;
  saleType: 'membership' | 'product';
  itemLabel: string;
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  totalPaise: number;
  costPaise: number;
  paymentMethod: 'cash' | 'upi_manual';
  upiReference: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  receiptNumber: string;
  status: 'completed' | 'refunded' | 'partial_refund';
  refundedPaise: number;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  clubId: string;
  category: string;
  description: string;
  amountPaise: number;
  incurredOn: string;
}

export interface CommissionRule {
  id: string;
  clubId: string;
  name: string;
  appliesTo: 'membership_sale' | 'product_sale';
  rateBps: number; // basis points (100 bps = 1%)
  isActive: boolean;
}

export interface CommissionRecord {
  id: string;
  clubId: string;
  coachId: string;
  coachName: string;
  saleId: string;
  amountPaise: number;
  status: 'accrued' | 'paid' | 'reversed';
  createdAt: string;
}

export interface PayoutRecord {
  id: string;
  clubId: string;
  coachId: string;
  coachName: string;
  amountPaise: number;
  method: 'cash' | 'upi_manual' | 'bank_transfer';
  referenceNo: string;
  paidAt: string;
}

export interface CoachFollowUp {
  id: string;
  clubId: string;
  coachId: string;
  customerId: string;
  customerName: string;
  dueDate: string;
  note: string;
  completed: boolean;
}
