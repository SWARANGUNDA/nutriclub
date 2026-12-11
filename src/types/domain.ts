export type AppLanguage = 'en' | 'te' | 'hi';

export type ClubRole = 'customer' | 'coach' | 'club_admin';
export type AppRole = ClubRole | 'super_admin' | 'public';

export type ConsentCategory =
  | 'necessary'
  | 'coach_health_access'
  | 'ai_processing'
  | 'promotional_comms'
  | 'public_stories'
  | 'before_after_photos';

export type PolicyType = 'privacy' | 'terms' | 'ai_disclaimer';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  preferredLanguage: AppLanguage;
  isSuperAdmin: boolean;
  mfaEnabled: boolean;
  accountStatus: 'active' | 'pending_deletion' | 'suspended';
  createdAt: string;
}

export interface Club {
  id: string;
  slug: string;
  name: string;
  status: 'pending' | 'active' | 'suspended';
  city: string;
  state: string;
  contactEmail: string;
  contactPhone: string;
  tagline: string;
  onlineProductSalesEnabled: boolean;
}

export interface ClubMembershipRole {
  id: string;
  clubId: string;
  clubName: string;
  clubSlug: string;
  userId: string;
  role: ClubRole;
  isActive: boolean;
}

export interface PolicyVersion {
  id: string;
  policyType: PolicyType;
  version: string;
  title: string;
  contentMd: string;
  isDraftLegalReview: boolean;
  isActive: boolean;
  effectiveAt: string;
}

export interface ConsentRecord {
  id: string;
  clubId: string;
  userId: string;
  category: ConsentCategory;
  policyVersionId: string | null;
  granted: boolean;
  grantedAt: string | null;
  withdrawnAt: string | null;
  actorUserId: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  clubId: string | null;
  actorUserId: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface DataRequest {
  id: string;
  clubId: string;
  userId: string;
  requestType: 'export' | 'deletion' | 'correction';
  status: 'pending' | 'in_review' | 'completed' | 'rejected';
  reason: string;
  createdAt: string;
}

export interface RetentionPolicy {
  id: string;
  clubId: string;
  dataCategory: 'attendance' | 'body_reports' | 'financial_records' | 'audit_logs' | 'ai_assessments';
  retainDays: number;
  autoPurgeImages: boolean;
}

export interface SupportTicket {
  id: string;
  clubId: string | null;
  userId: string;
  category: 'privacy_grievance' | 'billing' | 'technical' | 'general';
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
}

export interface SessionState {
  user: UserProfile;
  memberships: ClubMembershipRole[];
  activeClubId: string | null;
  activeRole: Exclude<AppRole, 'public'>;
  mfaVerified: boolean;
  isDemoSession: boolean;
}
