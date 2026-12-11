export interface SaasPlan {
  id: string;
  code: 'starter' | 'professional' | 'business' | string;
  name: string;
  monthlyPricePaise: number;
  customerLimit: number;
  storageLimitMb: number;
  aiMonthlyLimit: number;
  graceDays: number;
  isProvisional: boolean;
  isActive: boolean;
  entitlements: {
    aiExplanations: boolean;
    coachManagement: boolean;
    communityTools: boolean;
    customBranding: boolean;
    businessAnalytics: boolean;
  };
}

export interface SaasSubscription {
  id: string;
  clubId: string;
  clubName: string;
  planId: string;
  planName: string;
  status: 'trial' | 'active' | 'grace_period' | 'expired' | 'suspended';
  periodStart: string;
  periodEnd: string;
  graceUntil: string | null;
}

export interface SaasPayment {
  id: string;
  subscriptionId: string;
  clubId: string;
  clubName: string;
  planId: string;
  planName: string;
  amountPaise: number;
  method: 'upi_manual' | 'gateway_future';
  upiReference: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  paidAt: string;
}

export interface ClubUsageRecord {
  clubId: string;
  customersCount: number;
  storageUsedMb: number;
  aiCallsMonth: number;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  body: string;
  publishedAt: string;
}

export interface PlatformAnalytics {
  totalClubs: number;
  activeClubs: number;
  mrrPaise: number;
  arrPaise: number;
  totalStorageMb: number;
  totalAiCalls: number;
  openSupportTickets: number;
  planDistribution: Array<{ planName: string; count: number }>;
}
