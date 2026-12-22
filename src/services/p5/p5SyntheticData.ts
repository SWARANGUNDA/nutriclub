import { CLUB_A_ID, CLUB_B_ID } from '@/services/p0/syntheticStore';
import type {
  ClubFlavour,
  MembershipPaymentRecord,
  OfflineAttendanceQueueItem,
  ServingOrder,
  ServingTransactionEntry,
  WalletMembershipSummary,
} from '@/types/p5';

export interface P5SyntheticStore {
  flavours: ClubFlavour[];
  wallets: WalletMembershipSummary[];
  membershipPayments: MembershipPaymentRecord[];
  servingTransactions: ServingTransactionEntry[];
  orders: ServingOrder[];
  offlineQueue: OfflineAttendanceQueueItem[];
  lastTokenByClubDate: Record<string, number>;
}

export function createInitialP5Store(): P5SyntheticStore {
  const today = new Date().toISOString().slice(0, 10);
  return {
    flavours: [
      { id: 'flav-a-f1-van', clubId: CLUB_A_ID, beverageType: 'f1', flavourName: 'French Vanilla', isActive: true, sortOrder: 1 },
      { id: 'flav-a-f1-man', clubId: CLUB_A_ID, beverageType: 'f1', flavourName: 'Mango', isActive: true, sortOrder: 2 },
      { id: 'flav-a-f1-cho', clubId: CLUB_A_ID, beverageType: 'f1', flavourName: 'Dutch Chocolate', isActive: true, sortOrder: 3 },
      { id: 'flav-a-f1-kul', clubId: CLUB_A_ID, beverageType: 'f1', flavourName: 'Kulfi', isActive: true, sortOrder: 4 },
      { id: 'flav-a-af-lem', clubId: CLUB_A_ID, beverageType: 'afresh', flavourName: 'Lemon', isActive: true, sortOrder: 1 },
      { id: 'flav-a-af-gin', clubId: CLUB_A_ID, beverageType: 'afresh', flavourName: 'Ginger', isActive: true, sortOrder: 2 },
      { id: 'flav-a-af-tul', clubId: CLUB_A_ID, beverageType: 'afresh', flavourName: 'Tulsi', isActive: true, sortOrder: 3 },
      { id: 'flav-a-af-pea', clubId: CLUB_A_ID, beverageType: 'afresh', flavourName: 'Peach', isActive: true, sortOrder: 4 },
      { id: 'flav-b-f1-van', clubId: CLUB_B_ID, beverageType: 'f1', flavourName: 'French Vanilla', isActive: true, sortOrder: 1 },
      { id: 'flav-b-af-lem', clubId: CLUB_B_ID, beverageType: 'afresh', flavourName: 'Lemon', isActive: true, sortOrder: 1 },
    ],
    wallets: [
      {
        membershipId: 'mem-a-1',
        clubId: CLUB_A_ID,
        customerId: 'cust-a-1',
        customerName: 'Aarav Reddy (Demo Customer)',
        planName: '30-Day Monthly Club Membership',
        membershipCode: 'MEM-AARAV01',
        membershipQrCode: `svh360://wallet/${CLUB_A_ID}/mem-a-1`,
        status: 'active',
        startsOn: '2026-12-01',
        endsOn: '2026-12-30',
        f1Total: 30,
        f1Remaining: 21,
        afreshTotal: 30,
        afreshRemaining: 21,
        frozenAt: null,
        freezeReason: null,
        totalFrozenDays: 0,
        carryForwardEnabled: false,
        amountDuePaise: 150000, // ₹1,500 pending balance demo
        paidPaise: 500000,      // ₹5,000 paid so far on ₹6,500 monthly plan
      },
      {
        membershipId: 'mem-a-2',
        clubId: CLUB_A_ID,
        customerId: 'cust-a-2',
        customerName: 'Priya Sharma (Member Profile)',
        planName: '30-Day Monthly Club Membership',
        membershipCode: 'MEM-PRIYA02',
        membershipQrCode: `svh360://wallet/${CLUB_A_ID}/mem-a-2`,
        status: 'active',
        startsOn: '2026-12-01',
        endsOn: '2026-12-30',
        f1Total: 30,
        f1Remaining: 25,
        afreshTotal: 30,
        afreshRemaining: 25,
        frozenAt: null,
        freezeReason: null,
        totalFrozenDays: 0,
        carryForwardEnabled: true,
        amountDuePaise: 0,
        paidPaise: 650000,
      },
      {
        membershipId: 'mem-b-1',
        clubId: CLUB_B_ID,
        customerId: 'cust-b-1',
        customerName: 'Rohit Verma (Demo Customer - Club B)',
        planName: '4-Day Trial Pack',
        membershipCode: 'MEM-ROHIT01',
        membershipQrCode: `svh360://wallet/${CLUB_B_ID}/mem-b-1`,
        status: 'active',
        startsOn: '2026-12-10',
        endsOn: '2026-12-22',
        f1Total: 4,
        f1Remaining: 3,
        afreshTotal: 4,
        afreshRemaining: 3,
        frozenAt: null,
        freezeReason: null,
        totalFrozenDays: 0,
        carryForwardEnabled: false,
        amountDuePaise: 0,
        paidPaise: 100000,
      },
    ],
    membershipPayments: [
      {
        id: 'mpay-a-1',
        clubId: CLUB_A_ID,
        membershipId: 'mem-a-1',
        customerId: 'cust-a-1',
        amountPaise: 500000,
        method: 'upi_manual',
        referenceNo: 'UTR-PART-5000',
        verificationStatus: 'verified',
        paidAt: '2026-12-01T08:15:00.000Z',
      },
    ],
    servingTransactions: [
      {
        id: 'stx-1',
        clubId: CLUB_A_ID,
        membershipId: 'mem-a-1',
        beverageType: 'f1',
        delta: -1,
        balanceAfter: 21,
        reason: 'Legacy attendance check-in',
        createdAt: '2026-12-10T07:28:00.000Z',
      },
      {
        id: 'stx-2',
        clubId: CLUB_A_ID,
        membershipId: 'mem-a-1',
        beverageType: 'afresh',
        delta: -1,
        balanceAfter: 21,
        reason: 'Legacy attendance check-in',
        createdAt: '2026-12-10T07:28:00.000Z',
      },
    ],
    orders: [
      {
        id: 'ord-a-seed-1',
        clubId: CLUB_A_ID,
        attendanceId: null,
        customerId: 'cust-a-2',
        customerName: 'Priya Sharma (Member Profile)',
        membershipId: 'mem-a-2',
        guestName: null,
        serviceDate: today,
        tokenNumber: 1,
        orderType: 'pre_arrival',
        sessionSlot: 'morning',
        status: 'PREPARING',
        f1Servings: 1,
        afreshServings: 1,
        shakeFlavour: 'Mango',
        afreshFlavour: 'Tulsi',
        specialInstructions: 'Less sweet, warm Afresh',
        idempotencyKey: 'seed-token-a-1',
        balanceDeducted: false,
        inventoryDeducted: false,
        servedAt: null,
        cancelledAt: null,
        cancellationReason: null,
        createdAt: new Date().toISOString(),
      },
    ],
    offlineQueue: [],
    lastTokenByClubDate: {
      [`${CLUB_A_ID}:${today}`]: 1,
    },
  };
}

let p5Store = createInitialP5Store();

export function getP5Store(): P5SyntheticStore {
  return p5Store;
}

export function resetP5Store(): void {
  p5Store = createInitialP5Store();
}
