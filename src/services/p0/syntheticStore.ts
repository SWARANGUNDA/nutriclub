import type {
  AuditLogEntry,
  Club,
  ClubMembershipRole,
  ConsentRecord,
  DataRequest,
  PolicyVersion,
  RetentionPolicy,
  SupportTicket,
  UserProfile,
} from '@/types/domain';

export const CLUB_A_ID = '22222222-2222-4222-8222-222222222201';
export const CLUB_B_ID = '22222222-2222-4222-8222-222222222202';

export interface SyntheticDatabase {
  users: UserProfile[];
  clubs: Club[];
  memberships: ClubMembershipRole[];
  policies: PolicyVersion[];
  consents: ConsentRecord[];
  auditLogs: AuditLogEntry[];
  dataRequests: DataRequest[];
  retentionPolicies: RetentionPolicy[];
  supportTickets: SupportTicket[];
}

export function createInitialSyntheticDatabase(): SyntheticDatabase {
  const now = '2026-12-10T08:00:00.000Z';

  const users: UserProfile[] = [
    {
      id: 'u-cust-a',
      email: 'aarav.customer@demo.svh360.local',
      fullName: 'Aarav Reddy (Demo Customer)',
      phone: '+91-9000001001',
      preferredLanguage: 'en',
      isSuperAdmin: false,
      mfaEnabled: false,
      accountStatus: 'active',
      createdAt: now,
    },
    {
      id: 'u-coach-a',
      email: 'priya.coach@demo.svh360.local',
      fullName: 'Priya Sharma (Demo Coach & Member)',
      phone: '+91-9000001002',
      preferredLanguage: 'te',
      isSuperAdmin: false,
      mfaEnabled: false,
      accountStatus: 'active',
      createdAt: now,
    },
    {
      id: 'u-admin-a',
      email: 'kiran.admin@demo.svh360.local',
      fullName: 'Kiran Rao (Demo Club Admin - SVH Hyd)',
      phone: '+91-9000001003',
      preferredLanguage: 'en',
      isSuperAdmin: false,
      mfaEnabled: true,
      accountStatus: 'active',
      createdAt: now,
    },
    {
      id: 'u-admin-b',
      email: 'meera.admin@demo.svh360.local',
      fullName: 'Meera Nair (Demo Club Admin - VitalGreen)',
      phone: '+91-9000002001',
      preferredLanguage: 'hi',
      isSuperAdmin: false,
      mfaEnabled: true,
      accountStatus: 'active',
      createdAt: now,
    },
    {
      id: 'u-cust-b',
      email: 'rohit.customer@demo.svh360.local',
      fullName: 'Rohit Verma (Demo Customer - Club B)',
      phone: '+91-9000002002',
      preferredLanguage: 'hi',
      isSuperAdmin: false,
      mfaEnabled: false,
      accountStatus: 'active',
      createdAt: now,
    },
    {
      id: 'u-super',
      email: 'platform.owner@demo.svh360.local',
      fullName: 'Platform Owner (Demo Super Admin)',
      phone: '+91-9000009999',
      preferredLanguage: 'en',
      isSuperAdmin: true,
      mfaEnabled: true,
      accountStatus: 'active',
      createdAt: now,
    },
  ];

  const clubs: Club[] = [
    {
      id: CLUB_A_ID,
      slug: 'svh-hyderabad',
      name: 'SVH Nutrition Centre — Hyderabad',
      status: 'active',
      city: 'Hyderabad',
      state: 'Telangana',
      contactEmail: 'hello@svh-demo.local',
      contactPhone: '+91-9000000001',
      tagline: 'Community morning nutrition & healthy active lifestyle',
      onlineProductSalesEnabled: false,
    },
    {
      id: CLUB_B_ID,
      slug: 'vitalgreen-vijayawada',
      name: 'VitalGreen Wellness Club — Vijayawada',
      status: 'active',
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      contactEmail: 'hello@vitalgreen-demo.local',
      contactPhone: '+91-9000000002',
      tagline: 'Daily nutrition & balanced plate community',
      onlineProductSalesEnabled: false,
    },
  ];

  const memberships: ClubMembershipRole[] = [
    {
      id: 'm-1',
      clubId: CLUB_A_ID,
      clubName: clubs[0]!.name,
      clubSlug: clubs[0]!.slug,
      userId: 'u-cust-a',
      role: 'customer',
      isActive: true,
    },
    {
      id: 'm-2',
      clubId: CLUB_A_ID,
      clubName: clubs[0]!.name,
      clubSlug: clubs[0]!.slug,
      userId: 'u-coach-a',
      role: 'coach',
      isActive: true,
    },
    {
      id: 'm-3',
      clubId: CLUB_A_ID,
      clubName: clubs[0]!.name,
      clubSlug: clubs[0]!.slug,
      userId: 'u-coach-a',
      role: 'customer',
      isActive: true,
    },
    {
      id: 'm-4',
      clubId: CLUB_A_ID,
      clubName: clubs[0]!.name,
      clubSlug: clubs[0]!.slug,
      userId: 'u-admin-a',
      role: 'club_admin',
      isActive: true,
    },
    {
      id: 'm-5',
      clubId: CLUB_B_ID,
      clubName: clubs[1]!.name,
      clubSlug: clubs[1]!.slug,
      userId: 'u-admin-b',
      role: 'club_admin',
      isActive: true,
    },
    {
      id: 'm-6',
      clubId: CLUB_B_ID,
      clubName: clubs[1]!.name,
      clubSlug: clubs[1]!.slug,
      userId: 'u-cust-b',
      role: 'customer',
      isActive: true,
    },
  ];

  const policies: PolicyVersion[] = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      policyType: 'privacy',
      version: 'v1.0-draft',
      title: 'Privacy Notice (DRAFT — FOR PROFESSIONAL LEGAL REVIEW)',
      contentMd:
        'DRAFT NOTICE: SVH 360 collects only necessary profile, membership, attendance, and consented body composition records to deliver nutrition club services. Health metrics are isolated per club and never sold or cached in unsecured browser storage.',
      isDraftLegalReview: true,
      isActive: true,
      effectiveAt: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      policyType: 'terms',
      version: 'v1.0-draft',
      title: 'Terms & Conditions (DRAFT — FOR PROFESSIONAL LEGAL REVIEW)',
      contentMd:
        'DRAFT TERMS: SVH 360 is an independent club operations and wellness SaaS platform associated with SVH Nutrition Centre. It is not an official Herbalife software product. Membership validity, serving carry-forward, and refund policies remain configurable by each club.',
      isDraftLegalReview: true,
      isActive: true,
      effectiveAt: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      policyType: 'ai_disclaimer',
      version: 'v1.0-draft',
      title: 'AI Wellness Disclaimer (DRAFT — FOR PROFESSIONAL LEGAL REVIEW)',
      contentMd:
        'DRAFT DISCLAIMER: AI Wellness insights are purely educational and never diagnose diseases, prescribe treatment, or guarantee weight outcomes. Body composition readings vary with hydration and measurement conditions. Consult a qualified doctor for diabetes, thyroid, hypertension, pregnancy, or allergies.',
      isDraftLegalReview: true,
      isActive: true,
      effectiveAt: now,
    },
  ];

  const consents: ConsentRecord[] = [
    {
      id: 'c-1',
      clubId: CLUB_A_ID,
      userId: 'u-cust-a',
      category: 'necessary',
      policyVersionId: policies[0]!.id,
      granted: true,
      grantedAt: now,
      withdrawnAt: null,
      actorUserId: 'u-cust-a',
      createdAt: now,
    },
    {
      id: 'c-2',
      clubId: CLUB_A_ID,
      userId: 'u-cust-a',
      category: 'coach_health_access',
      policyVersionId: policies[0]!.id,
      granted: true,
      grantedAt: now,
      withdrawnAt: null,
      actorUserId: 'u-cust-a',
      createdAt: now,
    },
    {
      id: 'c-3',
      clubId: CLUB_A_ID,
      userId: 'u-cust-a',
      category: 'ai_processing',
      policyVersionId: policies[2]!.id,
      granted: true,
      grantedAt: now,
      withdrawnAt: null,
      actorUserId: 'u-cust-a',
      createdAt: now,
    },
    {
      id: 'c-4',
      clubId: CLUB_B_ID,
      userId: 'u-cust-b',
      category: 'necessary',
      policyVersionId: policies[0]!.id,
      granted: true,
      grantedAt: now,
      withdrawnAt: null,
      actorUserId: 'u-cust-b',
      createdAt: now,
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'al-1',
      clubId: CLUB_A_ID,
      actorUserId: 'u-admin-a',
      actorName: 'Kiran Rao',
      action: 'club.settings.initialized',
      entityType: 'club_settings',
      entityId: CLUB_A_ID,
      metadata: { onlineProductSalesEnabled: false },
      createdAt: now,
    },
    {
      id: 'al-2',
      clubId: CLUB_B_ID,
      actorUserId: 'u-admin-b',
      actorName: 'Meera Nair',
      action: 'club.settings.initialized',
      entityType: 'club_settings',
      entityId: CLUB_B_ID,
      metadata: { onlineProductSalesEnabled: false },
      createdAt: now,
    },
    {
      id: 'al-3',
      clubId: null,
      actorUserId: 'u-super',
      actorName: 'Platform Owner',
      action: 'platform.policies.published',
      entityType: 'policy_versions',
      entityId: 'v1.0-draft',
      metadata: { count: 3 },
      createdAt: now,
    },
  ];

  const retentionPolicies: RetentionPolicy[] = [
    {
      id: 'rp-1',
      clubId: CLUB_A_ID,
      dataCategory: 'body_reports',
      retainDays: 1095,
      autoPurgeImages: true,
    },
    {
      id: 'rp-2',
      clubId: CLUB_A_ID,
      dataCategory: 'financial_records',
      retainDays: 2920,
      autoPurgeImages: false,
    },
    {
      id: 'rp-3',
      clubId: CLUB_B_ID,
      dataCategory: 'body_reports',
      retainDays: 730,
      autoPurgeImages: true,
    },
  ];

  const dataRequests: DataRequest[] = [];
  const supportTickets: SupportTicket[] = [
    {
      id: 'st-1',
      clubId: CLUB_A_ID,
      userId: 'u-cust-a',
      category: 'general',
      subject: 'Update preferred language to Telugu',
      message: 'Verified profile language preference setting.',
      status: 'resolved',
      priority: 'low',
      createdAt: now,
    },
  ];

  return {
    users,
    clubs,
    memberships,
    policies,
    consents,
    auditLogs,
    dataRequests,
    retentionPolicies,
    supportTickets,
  };
}

let syntheticDb = createInitialSyntheticDatabase();

export function getSyntheticDb(): SyntheticDatabase {
  return syntheticDb;
}

export function resetSyntheticDb(): void {
  syntheticDb = createInitialSyntheticDatabase();
}
