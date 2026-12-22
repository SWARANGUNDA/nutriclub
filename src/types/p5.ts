export type SessionSlot = 'morning' | 'evening';
export type OrderType = 'dine_in' | 'takeaway' | 'guest' | 'pre_arrival';
export type ServingOrderStatus = 'WAITING' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';

export interface ClubFlavour {
  id: string;
  clubId: string;
  beverageType: 'f1' | 'afresh';
  flavourName: string;
  isActive: boolean;
  sortOrder: number;
}

export interface WalletMembershipSummary {
  membershipId: string;
  clubId: string;
  customerId: string;
  customerName: string;
  planName: string;
  membershipCode: string;
  membershipQrCode: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  startsOn: string;
  endsOn: string;
  f1Total: number;
  f1Remaining: number;
  afreshTotal: number;
  afreshRemaining: number;
  frozenAt: string | null;
  freezeReason: string | null;
  totalFrozenDays: number;
  carryForwardEnabled: boolean;
  amountDuePaise: number;
  paidPaise: number;
}

export interface MembershipPaymentRecord {
  id: string;
  clubId: string;
  membershipId: string;
  customerId: string;
  amountPaise: number;
  method: 'cash' | 'upi_manual' | 'bank_transfer';
  referenceNo: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  paidAt: string;
}

export interface ServingTransactionEntry {
  id: string;
  clubId: string;
  membershipId: string;
  beverageType: 'f1' | 'afresh';
  delta: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export interface ServingOrder {
  id: string;
  clubId: string;
  attendanceId: string | null;
  customerId: string | null;
  customerName: string;
  membershipId: string | null;
  guestName: string | null;
  serviceDate: string;
  tokenNumber: number;
  orderType: OrderType;
  sessionSlot: SessionSlot;
  status: ServingOrderStatus;
  f1Servings: number;
  afreshServings: number;
  shakeFlavour: string;
  afreshFlavour: string;
  specialInstructions: string;
  idempotencyKey: string;
  balanceDeducted: boolean;
  inventoryDeducted: boolean;
  servedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
}

export interface OfflineAttendanceQueueItem {
  idempotencyKey: string;
  clubId: string;
  customerId: string;
  customerName: string;
  sessionSlot: SessionSlot;
  attendanceType: 'member' | 'guest' | 'takeaway';
  clientRecordedAt: string;
  syncStatus: 'pending_sync' | 'synced' | 'conflict';
  conflictReason?: string;
}

export interface DailyActionCentreStats {
  todaysAttendance: number;
  pendingAttendance: number;
  activeMemberships: number;
  trialCustomers: number;
  trialsEndingToday: number;
  renewalsDue: number;
  bodyAnalysesDue: number;
  pendingPayments: number;
  pendingPrepOrders: number;
  lowStockProducts: number;
  expiringProducts: number;
  inactiveCustomers: number;
  followUpsDue: number;
  todaysCollectionsPaise: number;
  todaysExpensesPaise: number;
  outstandingDuesPaise: number;
}
