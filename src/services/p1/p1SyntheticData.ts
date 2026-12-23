import { CLUB_A_ID, CLUB_B_ID } from '@/services/p0/syntheticStore';
import type {
  AttendanceRecord,
  BodyReport,
  CoachRecord,
  CoachFollowUp,
  CommissionRecord,
  CommissionRule,
  CustomerRecord,
  ExpenseRecord,
  InventoryTransaction,
  MembershipPlan,
  MembershipRecord,
  PayoutRecord,
  ProductBatch,
  ProductItem,
  SaleRecord,
} from '@/types/p1';

export interface P1SyntheticStore {
  coaches: CoachRecord[];
  customers: CustomerRecord[];
  membershipPlans: MembershipPlan[];
  memberships: MembershipRecord[];
  attendance: AttendanceRecord[];
  bodyReports: BodyReport[];
  products: ProductItem[];
  batches: ProductBatch[];
  inventoryTx: InventoryTransaction[];
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  commissionRules: CommissionRule[];
  commissions: CommissionRecord[];
  payouts: PayoutRecord[];
  coachFollowUps: CoachFollowUp[];
}

export function createInitialP1Store(): P1SyntheticStore {
  const coaches: CoachRecord[] = [
    {
      id: 'coach-a-1',
      clubId: CLUB_A_ID,
      userId: 'u-coach-a',
      fullName: 'Priya Sharma (Demo Coach & Member)',
      email: 'priya.coach@demo.svh360.local',
      coachCode: 'SVH-C01',
      uplineCoachId: null,
      hierarchyLevel: 1,
      canRecordAttendance: true,
      canAddReports: true,
      status: 'active',
    },
  ];

  const customers: CustomerRecord[] = [
    {
      id: 'cust-a-1',
      clubId: CLUB_A_ID,
      userId: 'u-cust-a',
      fullName: 'Aarav Reddy (Demo Customer)',
      email: 'aarav.customer@demo.svh360.local',
      phone: '+91-9000001001',
      preferredLanguage: 'en',
      customerCode: 'SVH-M101',
      assignedCoachId: 'coach-a-1',
      gender: 'male',
      birthYear: 1995,
      heightCm: 174,
      wellnessGoal: 'fat_loss',
      dietaryPreference: 'South Indian Vegetarian + Eggs',
      allergies: [],
      medicalFlags: [],
      status: 'active',
      nextCheckupDate: '2026-12-18',
    },
    {
      id: 'cust-a-2',
      clubId: CLUB_A_ID,
      userId: 'u-coach-a',
      fullName: 'Priya Sharma (Member Profile)',
      email: 'priya.coach@demo.svh360.local',
      phone: '+91-9000001002',
      preferredLanguage: 'te',
      customerCode: 'SVH-M102',
      assignedCoachId: null,
      gender: 'female',
      birthYear: 1992,
      heightCm: 162,
      wellnessGoal: 'weight_maintenance',
      dietaryPreference: 'Vegetarian',
      allergies: ['Peanuts'],
      medicalFlags: [],
      status: 'active',
      nextCheckupDate: '2026-12-20',
    },
    {
      id: 'cust-b-1',
      clubId: CLUB_B_ID,
      userId: 'u-cust-b',
      fullName: 'Rohit Verma (Demo Customer - Club B)',
      email: 'rohit.customer@demo.svh360.local',
      phone: '+91-9000002002',
      preferredLanguage: 'hi',
      customerCode: 'VG-M201',
      assignedCoachId: null,
      gender: 'male',
      birthYear: 1990,
      heightCm: 170,
      wellnessGoal: 'energy_wellness',
      dietaryPreference: 'North Indian Vegetarian',
      allergies: [],
      medicalFlags: ['hypertension'],
      status: 'trial',
      nextCheckupDate: '2026-12-14',
    },
  ];

  const membershipPlans: MembershipPlan[] = [
    {
      id: 'plan-a-daily-combo',
      clubId: CLUB_A_ID,
      name: 'Daily Nutrition Combo (1 Shake + 1 Afresh)',
      planType: 'daily_combo',
      pricePaise: 25000, // ₹250 default configurable
      durationDays: 1,
      f1Servings: 1,
      afreshServings: 1,
      allowCarryForward: false,
      isActive: true,
    },
    {
      id: 'plan-a-trial',
      clubId: CLUB_A_ID,
      name: '4-Day Nutrition Trial',
      planType: 'trial',
      pricePaise: 100000, // ₹1,000
      durationDays: 4,
      f1Servings: 4,
      afreshServings: 4,
      allowCarryForward: false,
      isActive: true,
    },
    {
      id: 'plan-a-monthly',
      clubId: CLUB_A_ID,
      name: '30-Day Monthly Club Membership',
      planType: 'monthly',
      pricePaise: 650000, // ₹6,500
      durationDays: 30,
      f1Servings: 30,
      afreshServings: 30,
      allowCarryForward: false,
      isActive: true,
    },
    {
      id: 'plan-b-trial',
      clubId: CLUB_B_ID,
      name: '4-Day Trial Pack',
      planType: 'trial',
      pricePaise: 100000,
      durationDays: 4,
      f1Servings: 4,
      afreshServings: 4,
      allowCarryForward: false,
      isActive: true,
    },
  ];

  const memberships: MembershipRecord[] = [
    {
      id: 'mem-a-1',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      planId: 'plan-a-monthly',
      planName: '30-Day Monthly Club Membership',
      status: 'active',
      startsOn: '2026-12-01',
      endsOn: '2026-12-30',
      f1Total: 30,
      f1Remaining: 21,
      afreshTotal: 30,
      afreshRemaining: 21,
      paymentStatus: 'paid',
    },
    {
      id: 'mem-a-2',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-2',
      planId: 'plan-a-monthly',
      planName: '30-Day Monthly Club Membership',
      status: 'active',
      startsOn: '2026-12-01',
      endsOn: '2026-12-30',
      f1Total: 30,
      f1Remaining: 25,
      afreshTotal: 30,
      afreshRemaining: 25,
      paymentStatus: 'paid',
    },
    {
      id: 'mem-b-1',
      clubId: CLUB_B_ID,
      customerId: 'cust-b-1',
      planId: 'plan-b-trial',
      planName: '4-Day Trial Pack',
      status: 'active',
      startsOn: '2026-12-10',
      endsOn: '2026-12-14',
      f1Total: 4,
      f1Remaining: 3,
      afreshTotal: 4,
      afreshRemaining: 3,
      paymentStatus: 'paid',
    },
  ];

  const attendance: AttendanceRecord[] = [
    {
      id: 'att-1',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      membershipId: 'mem-a-1',
      checkInDate: '2026-12-08',
      checkedInAt: '2026-12-08T07:30:00.000Z',
      method: 'qr',
      recordedBy: 'u-cust-a',
      status: 'present',
      f1Deducted: 1,
      afreshDeducted: 1,
      notes: 'Morning club check-in',
    },
    {
      id: 'att-2',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      membershipId: 'mem-a-1',
      checkInDate: '2026-12-09',
      checkedInAt: '2026-12-09T07:35:00.000Z',
      method: 'qr',
      recordedBy: 'u-cust-a',
      status: 'present',
      f1Deducted: 1,
      afreshDeducted: 1,
      notes: 'Morning club check-in',
    },
    {
      id: 'att-3',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      membershipId: 'mem-a-1',
      checkInDate: '2026-12-10',
      checkedInAt: '2026-12-10T07:28:00.000Z',
      method: 'manual',
      recordedBy: 'u-coach-a',
      status: 'present',
      f1Deducted: 1,
      afreshDeducted: 1,
      notes: 'Recorded by coach',
    },
  ];

  const bodyReports: BodyReport[] = [
    {
      id: 'rep-a-1',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      measuredAt: '2026-11-10T08:00:00.000Z',
      reportType: 'initial',
      source: 'manual',
      deviceModel: 'Omron HBF-375',
      recordedBy: 'Priya Sharma',
      validationStatus: 'confirmed',
      measurements: {
        weightKg: 84.5,
        heightCm: 174,
        bmi: 27.91,
        bodyFatPct: 28.4,
        visceralFat: 12.0,
        subcutaneousFatPct: 22.8,
        bmrKcal: 1740,
        metabolicAge: 38,
        skeletalMusclePct: 29.1,
      },
      revisions: [],
    },
    {
      id: 'rep-a-2',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      measuredAt: '2026-11-14T08:00:00.000Z',
      reportType: 'day4',
      source: 'manual',
      deviceModel: 'Omron HBF-375',
      recordedBy: 'Priya Sharma',
      validationStatus: 'confirmed',
      measurements: {
        weightKg: 83.6,
        heightCm: 174,
        bmi: 27.61,
        bodyFatPct: 27.9,
        visceralFat: 11.5,
        subcutaneousFatPct: 22.3,
        bmrKcal: 1735,
        metabolicAge: 37,
        skeletalMusclePct: 29.4,
      },
      revisions: [],
    },
    {
      id: 'rep-a-3',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      measuredAt: '2026-12-09T08:00:00.000Z',
      reportType: 'monthly',
      source: 'manual',
      deviceModel: 'Omron HBF-375',
      recordedBy: 'Priya Sharma',
      validationStatus: 'confirmed',
      measurements: {
        weightKg: 80.2,
        heightCm: 174,
        bmi: 26.49,
        bodyFatPct: 25.6,
        visceralFat: 10.0,
        subcutaneousFatPct: 20.5,
        bmrKcal: 1720,
        metabolicAge: 34,
        skeletalMusclePct: 30.8,
      },
      revisions: [],
    },
    {
      id: 'rep-b-1',
      clubId: CLUB_B_ID,
      customerId: 'cust-b-1',
      measuredAt: '2026-12-10T08:15:00.000Z',
      reportType: 'initial',
      source: 'manual',
      deviceModel: 'Omron HBF-375',
      recordedBy: 'Meera Nair',
      validationStatus: 'confirmed',
      measurements: {
        weightKg: 76.0,
        heightCm: 170,
        bmi: 26.3,
        bodyFatPct: 24.5,
        visceralFat: 9.5,
        subcutaneousFatPct: 19.2,
        bmrKcal: 1650,
        metabolicAge: 35,
        skeletalMusclePct: 31.2,
      },
      revisions: [],
    },
  ];

  const products: ProductItem[] = [
    {
      id: 'prod-a-f1',
      clubId: CLUB_A_ID,
      sku: 'HL-F1-VAN-500',
      category: 'Daily Nutrition Shakes',
      name: 'Formula 1 Nutritional Shake Mix (500 g)',
      description:
        'Balanced meal-replacement nutritional shake mix used in daily club servings. Verify official tub label for flavour-specific values.',
      imageUrl: '/images/product-formula1.jpg',
      mrpPaise: 244500,
      ingredientsText: 'Soy protein isolate, dietary fibre, vitamins & minerals blend (refer to physical pack label).',
      nutritionPerServing: {
        servingSize: '25 g (with skimmed milk / water as directed)',
        protein: 'Approx. 9 g per 25 g powder',
        dietaryFibre: 'Approx. 3 g per 25 g powder',
      },
      usageInstructions: 'Blend 25 g with 300 ml water or skimmed milk as part of a balanced nutrition plan.',
      allergensText: 'Contains Soy. Check pack label for milk/nut manufacturing advisories.',
      isVerified: true,
      isAvailable: true,
    },
    {
      id: 'prod-a-afresh',
      clubId: CLUB_A_ID,
      sku: 'HL-AFR-LEM-50',
      category: 'Refreshing Beverages',
      name: 'Afresh Energy Drink Mix (50 g)',
      description:
        'Refreshing herbal tea extract beverage served at SVH Nutrition Centre. Contains natural caffeine from orange pekoe / green tea extract.',
      imageUrl: '/images/product-afresh.jpg',
      mrpPaise: 85500,
      ingredientsText: 'Maltodextrin, orange pekoe extract, green tea extract, natural flavourings (refer to pack label).',
      nutritionPerServing: {
        servingSize: '1 g in 160 ml hot/cold water',
        caffeine: 'Approx. 40 mg per serving',
      },
      usageInstructions: 'Mix 1 g (approx. half spoon) in 160 ml hot or cold water. Not recommended for children or pregnant women.',
      allergensText: 'Refer to physical pack label.',
      isVerified: true,
      isAvailable: true,
    },
    {
      id: 'prod-a-ppp',
      clubId: CLUB_A_ID,
      sku: 'HL-PPP-200',
      category: 'Protein Supplements',
      name: 'Personalised Protein Powder (200 g)',
      description: 'Soy and whey protein blend to support daily protein intake goals alongside balanced meals.',
      imageUrl: '/images/product-protein.jpg',
      mrpPaise: 141000,
      ingredientsText: 'Soy protein isolate, whey protein concentrate (refer to physical pack label).',
      nutritionPerServing: {
        servingSize: '6 g',
        protein: 'Approx. 5 g per serving',
      },
      usageInstructions: 'Add 1–2 servings to Formula 1 shake or daily beverage as needed.',
      allergensText: 'Contains Soy and Milk.',
      isVerified: true,
      isAvailable: true,
    },
    {
      id: 'prod-b-f1',
      clubId: CLUB_B_ID,
      sku: 'VG-F1-500',
      category: 'Daily Nutrition Shakes',
      name: 'Formula 1 Nutritional Shake Mix (500 g)',
      description: 'Daily club shake mix stocked at VitalGreen Wellness Club.',
      imageUrl: '/images/product-formula1.jpg',
      mrpPaise: 244500,
      ingredientsText: 'Soy protein isolate, fibre, micronutrients (refer to pack label).',
      nutritionPerServing: { servingSize: '25 g', protein: 'Approx. 9 g' },
      usageInstructions: 'Prepare per label directions.',
      allergensText: 'Contains Soy.',
      isVerified: true,
      isAvailable: true,
    },
  ];

  const batches: ProductBatch[] = [
    {
      id: 'batch-a-1',
      clubId: CLUB_A_ID,
      productId: 'prod-a-f1',
      batchCode: 'B26-F1-01',
      expiryDate: '2027-06-30',
      quantityOnHand: 18,
      lowStockThreshold: 6,
      unitCostPaise: 165000,
    },
    {
      id: 'batch-a-2',
      clubId: CLUB_A_ID,
      productId: 'prod-a-afresh',
      batchCode: 'B26-AF-04',
      expiryDate: '2027-01-15', // near expiry warning!
      quantityOnHand: 4, // low stock warning!
      lowStockThreshold: 5,
      unitCostPaise: 58000,
    },
  ];

  const inventoryTx: InventoryTransaction[] = [
    {
      id: 'itx-1',
      clubId: CLUB_A_ID,
      productId: 'prod-a-f1',
      batchId: 'batch-a-1',
      txType: 'addition',
      quantityDelta: 18,
      reason: 'Opening club stock',
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ];

  const sales: SaleRecord[] = [
    {
      id: 'sale-a-1',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      customerName: 'Aarav Reddy (Demo Customer)',
      saleType: 'membership',
      itemLabel: '30-Day Monthly Club Membership',
      quantity: 1,
      unitPricePaise: 650000,
      discountPaise: 0,
      totalPaise: 650000,
      costPaise: 220000,
      paymentMethod: 'upi_manual',
      upiReference: 'UPI-6345981201',
      verificationStatus: 'verified',
      receiptNumber: 'SVH-2026-0001',
      status: 'completed',
      refundedPaise: 0,
      createdAt: '2026-12-01T08:15:00.000Z',
    },
    {
      id: 'sale-b-1',
      clubId: CLUB_B_ID,
      customerId: 'cust-b-1',
      customerName: 'Rohit Verma (Demo Customer - Club B)',
      saleType: 'membership',
      itemLabel: '4-Day Trial Pack',
      quantity: 1,
      unitPricePaise: 100000,
      discountPaise: 0,
      totalPaise: 100000,
      costPaise: 32000,
      paymentMethod: 'cash',
      upiReference: '',
      verificationStatus: 'verified',
      receiptNumber: 'VG-2026-0001',
      status: 'completed',
      refundedPaise: 0,
      createdAt: '2026-12-10T08:00:00.000Z',
    },
  ];

  const expenses: ExpenseRecord[] = [
    {
      id: 'exp-a-1',
      clubId: CLUB_A_ID,
      category: 'Club Rent & Utilities',
      description: 'December centre rent & water dispensers',
      amountPaise: 1800000,
      incurredOn: '2026-12-02',
    },
  ];

  // V2.1: Legacy automatic 5% membership commission rule disabled for new transactions.
  // Historical commission record `com-a-1` is preserved strictly for audit transparency.
  const commissionRules: CommissionRule[] = [
    {
      id: 'cr-a-1',
      clubId: CLUB_A_ID,
      name: 'Legacy Membership Commission (Disabled in V2 — Replaced by Milestone Rewards)',
      appliesTo: 'membership_sale',
      rateBps: 0,
      isActive: false,
    },
  ];

  const commissions: CommissionRecord[] = [
    {
      id: 'com-a-1',
      clubId: CLUB_A_ID,
      coachId: 'coach-a-1',
      coachName: 'Priya Sharma (Demo Coach & Member)',
      saleId: 'sale-a-1',
      amountPaise: 32500, // ₹325
      status: 'accrued',
      createdAt: '2026-12-01T08:15:00.000Z',
    },
  ];

  const payouts: PayoutRecord[] = [];
  const coachFollowUps: CoachFollowUp[] = [
    {
      id: 'cfu-1',
      clubId: CLUB_A_ID,
      coachId: 'coach-a-1',
      customerId: 'cust-a-1',
      customerName: 'Aarav Reddy (Demo Customer)',
      dueDate: '2026-12-14',
      note: 'Check hydration consistency & schedule weekly Day-30 body check-up',
      completed: false,
    },
  ];

  return {
    coaches,
    customers,
    membershipPlans,
    memberships,
    attendance,
    bodyReports,
    products,
    batches,
    inventoryTx,
    sales,
    expenses,
    commissionRules,
    commissions,
    payouts,
    coachFollowUps,
  };
}

let p1Store = createInitialP1Store();

export function getP1Store(): P1SyntheticStore {
  return p1Store;
}

export function resetP1Store(): void {
  p1Store = createInitialP1Store();
}
