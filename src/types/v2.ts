import type { AppLanguage } from '@/types/domain';

export type V2CustomerLifecycleStatus =
  | 'enquiry'
  | 'trial'
  | 'active'
  | 'inactive'
  | 'expired'
  | 'suspended'
  | 'reactivated'
  | 'archived';

export type AcquisitionSource = 'coach_referral' | 'walk_in' | 'online_trial' | 'event' | 'other';

export type CoachRewardType =
  | 'outing'
  | 'resort'
  | 'dinner'
  | 'couple_experience'
  | 'product_gift'
  | 'gift_voucher'
  | 'cash_incentive'
  | 'custom';

export type CoachRewardStatus =
  | 'in_progress'
  | 'provisionally_eligible'
  | 'pending_owner_review'
  | 'approved'
  | 'issued'
  | 'declined'
  | 'adjustment_required';

export interface ClubBusinessSettings {
  clubId: string;
  timezone: string;
  currency: string;
  legacyAutoCommissionEnabled: boolean;
  revenueRecognitionPolicy: string;
  aiEnabled: boolean;
  aiCustomerDailyLimit: number;
  aiCoachDailyLimit: number;
  foodScanLimit: number;
  foodScanResetPeriod: 'daily' | 'weekly' | 'monthly';
}

export interface PermanentCustomerCoachLink {
  customerId: string;
  customerCode: string;
  fullName: string;
  phone: string;
  originalReferringCoachId: string | null;
  acquisitionSource: AcquisitionSource;
  joiningDate: string;
  lifecycleStatus: V2CustomerLifecycleStatus;
}

export interface CoachHierarchyNode {
  coachId: string;
  coachName: string;
  parentCoachId: string | null;
  lineDepth: number;
  status: 'active' | 'inactive';
  joiningDate: string;
  directCustomers: number;
  activeCustomers: number;
  monthlyQualifiedCustomers: number;
  lifetimeQualifiedCustomers: number;
  directCoachesCount: number;
  associatedClubsCount: number;
  children: CoachHierarchyNode[];
}

export interface CoachRewardRule {
  id: string;
  clubId: string;
  milestoneCount: number;
  rewardLevel: number;
  rewardType: CoachRewardType;
  rewardTitle: string;
  rewardDescription: string;
  rewardCostPaise: number;
  eligiblePlanTypes: Array<'monthly' | 'custom'>;
  isActive: boolean;
}

export interface ReferralQualification {
  id: string;
  clubId: string;
  customerId: string;
  customerName: string;
  originalCoachId: string;
  qualifyingMembershipId: string;
  qualifiedOn: string;
  qualificationMonth: string; // YYYY-MM in Asia/Kolkata
  status: 'qualified' | 'flagged_refund_review' | 'voided';
  reviewNotes: string;
}

export interface CoachRewardIssuance {
  id: string;
  clubId: string;
  coachId: string;
  coachName: string;
  periodMonth: string;
  ruleId: string;
  milestoneCount: number;
  rewardTitle: string;
  rewardCostPaise: number;
  status: CoachRewardStatus;
  issuedAt: string | null;
}

export interface CoachRewardSummary {
  coachId: string;
  periodMonth: string;
  monthlyQualified: number;
  pendingFullPayment: number;
  lifetimeQualified: number;
  currentMilestone: CoachRewardRule | null;
  nextMilestone: CoachRewardRule | null;
  customersRemaining: number;
  progressPct: number;
  status: CoachRewardStatus;
}

export interface InstalmentDueItem {
  membershipId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  originalCoachName: string;
  planName: string;
  totalAmountPaise: number;
  verifiedPaidPaise: number;
  remainingDuePaise: number;
  lastPaymentDate: string | null;
  promisedDate: string | null;
  daysOverdue: number;
  followUpStatus: 'open' | 'promised' | 'cleared' | 'overdue';
  preferredLanguage: AppLanguage;
}

export interface RecipeVersionIngredient {
  id: string;
  ingredientRole: 'formula1' | 'shake_mate' | 'protein' | 'afresh' | 'extra';
  productId: string | null;
  label: string;
  scoops: number;
  gramsPerScoop: number | null; // NULL strictly blocks inaccurate auto gram deduction!
  fixedGrams: number;
  defaultPackGrams: number;
  batchCostPaise: number;
}

export interface RecipeVersion {
  id: string;
  clubId: string;
  beverageType: 'f1' | 'afresh' | 'daily_combo';
  versionNo: number;
  label: string;
  effectiveFrom: string;
  isActive: boolean;
  ingredients: RecipeVersionIngredient[];
}

export interface RetailSaleRecord {
  id: string;
  clubId: string;
  customerId: string | null;
  customerName: string;
  originalCoachId: string | null;
  productId: string;
  productName: string;
  flavour: string;
  batchId: string;
  quantity: number;
  unitCostPaise: number;
  sellingPricePaise: number;
  discountPaise: number;
  netAmountPaise: number;
  totalCostPaise: number;
  grossProfitPaise: number;
  paymentMethod: 'cash' | 'upi' | 'bank_transfer' | 'other';
  paymentStatus: 'unpaid' | 'partially_paid' | 'pending_verification' | 'fully_paid' | 'refunded' | 'partially_refunded' | 'cancelled';
  amountPaidPaise: number;
  outstandingPaise: number;
  saleDate: string;
}

export interface V2FinancialSummary {
  clubRevenuePaise: number;
  retailRevenuePaise: number;
  servingCogsPaise: number;
  retailCogsPaise: number;
  clubGrossProfitPaise: number;
  retailGrossProfitPaise: number;
  operatingExpensesPaise: number;
  rewardExpensesPaise: number;
  inventoryLossesPaise: number;
  operatingProfitPaise: number;
  inventoryAssetValuePaise: number;
  cashInflowPaise: number;
  cashOutflowPaise: number;
  deferredAdvancesPaise: number;
  outstandingDuesPaise: number;
  profitMarginPct: number;
}

export type V2AiLanguage = AppLanguage | 'tenglish';

export interface EphemeralAiMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  detectedLanguage: V2AiLanguage;
  timestamp: string;
}

export interface AiUsageCounterSummary {
  featureType: 'customer_ai' | 'coach_ai' | 'owner_progress_report' | 'food_scanner';
  usagePeriod: string;
  requestCount: number;
  maxLimit: number;
  aiEnabled: boolean;
}
