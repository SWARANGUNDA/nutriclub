import { getSupabaseClient, isDemoModeEnabled } from '@/lib/supabase';
import { getSafeUiPreference, removeSafeUiPreference, setSafeUiPreference } from '@/lib/storage';
import type {
  AppRole,
  AuditLogEntry,
  Club,
  ClubMembershipRole,
  ConsentCategory,
  ConsentRecord,
  DataRequest,
  PolicyVersion,
  RetentionPolicy,
  SessionState,
  SupportTicket,
  UserProfile,
} from '@/types/domain';
import type {
  ClubOnboardingInput,
  DataRequestInput,
  ProfileUpdateInput,
  RegisterCustomerInput,
  SupportTicketInput,
} from '@/schemas/p0';
import { getSyntheticDb } from '@/services/p0/syntheticStore';

function resolveDefaultRole(user: UserProfile, memberships: ClubMembershipRole[]): {
  activeClubId: string | null;
  activeRole: Exclude<AppRole, 'public'>;
} {
  if (user.isSuperAdmin) {
    return { activeClubId: null, activeRole: 'super_admin' };
  }
  const primary = memberships[0];
  if (primary) {
    return { activeClubId: primary.clubId, activeRole: primary.role };
  }
  return { activeClubId: null, activeRole: 'customer' };
}

export const p0Service = {
  async listDemoUsers(): Promise<UserProfile[]> {
    if (!isDemoModeEnabled()) return [];
    return [...getSyntheticDb().users];
  },

  async listActiveClubs(): Promise<Club[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('clubs')
        .select('id, slug, name, status, city, state, contact_email, contact_phone, branding_json')
        .eq('status', 'active')
        .order('name');
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        slug: row.slug as string,
        name: row.name as string,
        status: row.status as Club['status'],
        city: (row.city as string) ?? '',
        state: (row.state as string) ?? '',
        contactEmail: (row.contact_email as string) ?? '',
        contactPhone: (row.contact_phone as string) ?? '',
        tagline: ((row.branding_json as Record<string, string> | null)?.tagline as string) ?? '',
        onlineProductSalesEnabled: false,
      }));
    }
    return getSyntheticDb().clubs.filter((c) => c.status === 'active');
  },

  async restoreSession(): Promise<SessionState | null> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      const authUser = data.session?.user;
      if (!authUser) return null;

      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();
      if (profErr || !profile) return null;

      const { data: memberRows } = await supabase
        .from('club_members')
        .select('id, club_id, user_id, role, is_active, clubs(name, slug)')
        .eq('user_id', authUser.id)
        .eq('is_active', true);

      const memberships: ClubMembershipRole[] = (memberRows ?? []).map((row) => {
        const clubInfo = row.clubs as unknown as { name?: string; slug?: string } | null;
        return {
          id: row.id as string,
          clubId: row.club_id as string,
          clubName: clubInfo?.name ?? 'Club',
          clubSlug: clubInfo?.slug ?? '',
          userId: row.user_id as string,
          role: row.role as ClubMembershipRole['role'],
          isActive: row.is_active as boolean,
        };
      });

      const userProfile: UserProfile = {
        id: profile.id as string,
        email: authUser.email ?? '',
        fullName: profile.full_name as string,
        phone: (profile.phone as string) ?? '',
        preferredLanguage: (profile.preferred_language as UserProfile['preferredLanguage']) ?? 'en',
        isSuperAdmin: Boolean(profile.is_super_admin),
        mfaEnabled: Boolean(profile.mfa_enabled),
        accountStatus: (profile.account_status as UserProfile['accountStatus']) ?? 'active',
        createdAt: profile.created_at as string,
      };

      const defaults = resolveDefaultRole(userProfile, memberships);
      return {
        user: userProfile,
        memberships,
        activeClubId: defaults.activeClubId,
        activeRole: defaults.activeRole,
        mfaVerified: !userProfile.mfaEnabled,
        isDemoSession: false,
      };
    }

    if (isDemoModeEnabled()) {
      const demoUserId = getSafeUiPreference('svh360_demo_user_id');
      if (!demoUserId) return null;
      return this.signInDemoUser(demoUserId);
    }

    return null;
  },

  async signInWithPassword(email: string, password: string): Promise<SessionState> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        throw new Error(error?.message ?? 'Unable to sign in');
      }
      const restored = await this.restoreSession();
      if (!restored) throw new Error('User profile missing. Contact club administrator.');
      return restored;
    }

    if (!isDemoModeEnabled()) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
    }

    const db = getSyntheticDb();
    const matched = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!matched) {
      throw new Error('No synthetic demo account matches that email. Use the Demo Role Switcher or register.');
    }
    return this.signInDemoUser(matched.id);
  },

  async signInDemoUser(userId: string): Promise<SessionState> {
    if (!isDemoModeEnabled()) {
      throw new Error('Demo login is disabled in production.');
    }
    const db = getSyntheticDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('Synthetic user not found');

    const memberships = db.memberships.filter((m) => m.userId === user.id && m.isActive);
    const defaults = resolveDefaultRole(user, memberships);

    setSafeUiPreference('svh360_demo_user_id', user.id);

    return {
      user,
      memberships,
      activeClubId: defaults.activeClubId,
      activeRole: defaults.activeRole,
      mfaVerified: !(user.mfaEnabled && (defaults.activeRole === 'club_admin' || defaults.activeRole === 'super_admin')),
      isDemoSession: true,
    };
  },

  async registerCustomer(input: RegisterCustomerInput): Promise<SessionState> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: {
            full_name: input.fullName,
            phone: input.phone,
            preferred_language: input.preferredLanguage,
          },
        },
      });
      if (error || !data.user) throw new Error(error?.message ?? 'Registration failed');
      const restored = await this.restoreSession();
      if (!restored) {
        throw new Error('Registration submitted. Check email verification instructions before signing in.');
      }
      return restored;
    }

    if (!isDemoModeEnabled()) {
      throw new Error('Supabase configuration required for registration.');
    }

    const db = getSyntheticDb();
    if (db.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const club = db.clubs.find((c) => c.id === input.clubId);
    if (!club) throw new Error('Selected club does not exist.');

    const now = new Date().toISOString();
    const newUser: UserProfile = {
      id: `u-${crypto.randomUUID().slice(0, 8)}`,
      email: input.email,
      fullName: input.fullName,
      phone: input.phone,
      preferredLanguage: input.preferredLanguage,
      isSuperAdmin: false,
      mfaEnabled: false,
      accountStatus: 'active',
      createdAt: now,
    };
    db.users.push(newUser);
    db.memberships.push({
      id: `m-${crypto.randomUUID().slice(0, 8)}`,
      clubId: club.id,
      clubName: club.name,
      clubSlug: club.slug,
      userId: newUser.id,
      role: 'customer',
      isActive: true,
    });
    const privacyPolicy = db.policies.find((p) => p.policyType === 'privacy');
    db.consents.push({
      id: `c-${crypto.randomUUID().slice(0, 8)}`,
      clubId: club.id,
      userId: newUser.id,
      category: 'necessary',
      policyVersionId: privacyPolicy?.id ?? null,
      granted: true,
      grantedAt: now,
      withdrawnAt: null,
      actorUserId: newUser.id,
      createdAt: now,
    });
    db.auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId: club.id,
      actorUserId: newUser.id,
      actorName: newUser.fullName,
      action: 'customer.registered',
      entityType: 'profiles',
      entityId: newUser.id,
      metadata: { language: input.preferredLanguage },
      createdAt: now,
    });

    return this.signInDemoUser(newUser.id);
  },

  async requestPasswordRecovery(email: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw new Error(error.message);
      return;
    }
    if (!email.includes('@')) throw new Error('Valid email required');
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    removeSafeUiPreference('svh360_demo_user_id');
  },

  async verifyMfaChallenge(code: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totp = factors?.totp?.[0];
      if (!totp) return false;
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId: totp.id });
      if (chErr || !challenge) return false;
      const { error: verErr } = await supabase.auth.mfa.verify({
        factorId: totp.id,
        challengeId: challenge.id,
        code: code.trim(),
      });
      return !verErr;
    }
    return /^\d{6}$/.test(code.trim());
  },

  async verifyMfaCode(code: string): Promise<boolean> {
    return this.verifyMfaChallenge(code);
  },

  async enrollAdminMfa(): Promise<{ factorId: string; qrCode: string; secret: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      throw new Error('Live TOTP MFA enrollment requires a configured Supabase project. In demo mode, enter any 6-digit code during MFA verification.');
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'SVH 360 Admin' });
    if (error || !data) throw new Error(error?.message ?? 'Unable to enroll MFA factor');
    return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
  },

  async confirmAdminMfaEnrollment(userId: string, factorId: string, code: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase configuration required');
    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
    if (chErr || !challenge) throw new Error(chErr?.message ?? 'Unable to start MFA challenge');
    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    if (verErr) throw new Error(verErr.message);
    await supabase.from('profiles').update({ mfa_enabled: true }).eq('id', userId);
  },

  async unenrollAdminMfa(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase configuration required');
    const { data: factors } = await supabase.auth.mfa.listFactors();
    for (const f of factors?.totp ?? []) {
      await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    await supabase.from('profiles').update({ mfa_enabled: false }).eq('id', userId);
  },

  assertContextAccess(
    session: SessionState,
    targetClubId: string | null,
    targetRole: Exclude<AppRole, 'public'>,
  ): { activeClubId: string | null; activeRole: Exclude<AppRole, 'public'> } {
    if (targetRole === 'super_admin') {
      if (!session.user.isSuperAdmin) {
        throw new Error('Access denied: Super Admin privilege required.');
      }
      return { activeClubId: null, activeRole: 'super_admin' };
    }
    const match = session.memberships.find(
      (m) => m.clubId === targetClubId && m.role === targetRole && m.isActive,
    );
    if (!match) {
      throw new Error('Access denied: You do not hold that role in the selected club.');
    }
    return { activeClubId: match.clubId, activeRole: match.role };
  },

  async onboardClub(session: SessionState, input: ClubOnboardingInput): Promise<Club> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('create_club_onboarding', {
        p_name: input.name,
        p_slug: input.slug,
        p_city: input.city,
        p_state: input.state,
        p_contact_email: input.contactEmail,
        p_contact_phone: input.contactPhone,
      });
      if (error) throw new Error(error.message);
      return {
        id: data as string,
        slug: input.slug,
        name: input.name,
        status: 'pending',
        city: input.city,
        state: input.state,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,
        tagline: 'Healthy Active Lifestyle',
        onlineProductSalesEnabled: false,
      };
    }

    const db = getSyntheticDb();
    if (db.clubs.some((c) => c.slug === input.slug)) {
      throw new Error('A club with this slug already exists.');
    }
    const newClub: Club = {
      id: crypto.randomUUID(),
      slug: input.slug,
      name: input.name,
      status: 'pending',
      city: input.city,
      state: input.state,
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      tagline: 'Healthy Active Lifestyle',
      onlineProductSalesEnabled: false,
    };
    db.clubs.push(newClub);
    db.memberships.push({
      id: `m-${crypto.randomUUID().slice(0, 8)}`,
      clubId: newClub.id,
      clubName: newClub.name,
      clubSlug: newClub.slug,
      userId: session.user.id,
      role: 'club_admin',
      isActive: true,
    });
    db.auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId: newClub.id,
      actorUserId: session.user.id,
      actorName: session.user.fullName,
      action: 'club.onboarded',
      entityType: 'clubs',
      entityId: newClub.id,
      metadata: { status: 'pending' },
      createdAt: new Date().toISOString(),
    });
    return newClub;
  },

  async updateProfile(userId: string, input: ProfileUpdateInput): Promise<UserProfile> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: input.fullName,
          phone: input.phone,
          preferred_language: input.preferredLanguage,
        })
        .eq('id', userId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update profile');
      return {
        id: data.id as string,
        email: '',
        fullName: data.full_name as string,
        phone: (data.phone as string) ?? '',
        preferredLanguage: data.preferred_language as UserProfile['preferredLanguage'],
        isSuperAdmin: Boolean(data.is_super_admin),
        mfaEnabled: Boolean(data.mfa_enabled),
        accountStatus: data.account_status as UserProfile['accountStatus'],
        createdAt: data.created_at as string,
      };
    }

    const db = getSyntheticDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found');
    user.fullName = input.fullName;
    user.phone = input.phone;
    user.preferredLanguage = input.preferredLanguage;
    return { ...user };
  },

  async getActivePolicies(): Promise<PolicyVersion[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('policy_versions')
        .select('*')
        .eq('is_active', true);
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        id: p.id as string,
        policyType: p.policy_type as PolicyVersion['policyType'],
        version: p.version as string,
        title: p.title as string,
        contentMd: p.content_md as string,
        isDraftLegalReview: Boolean(p.is_draft_legal_review),
        isActive: Boolean(p.is_active),
        effectiveAt: p.effective_at as string,
      }));
    }
    return getSyntheticDb().policies.filter((p) => p.isActive);
  },

  async getConsents(clubId: string, userId: string): Promise<ConsentRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('consents')
        .select('*')
        .eq('club_id', clubId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((c) => ({
        id: c.id as string,
        clubId: c.club_id as string,
        userId: c.user_id as string,
        category: c.category as ConsentCategory,
        policyVersionId: (c.policy_version_id as string) ?? null,
        granted: Boolean(c.granted),
        grantedAt: (c.granted_at as string) ?? null,
        withdrawnAt: (c.withdrawn_at as string) ?? null,
        actorUserId: c.actor_user_id as string,
        createdAt: c.created_at as string,
      }));
    }
    return getSyntheticDb()
      .consents.filter((c) => c.clubId === clubId && c.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async setConsent(
    clubId: string,
    userId: string,
    category: ConsentCategory,
    granted: boolean,
    policyVersionId: string | null,
  ): Promise<ConsentRecord> {
    if (category === 'necessary' && !granted) {
      throw new Error('Necessary service consent cannot be withdrawn while keeping an active account. Submit an account deletion request instead.');
    }

    const now = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('consents')
        .insert({
          club_id: clubId,
          user_id: userId,
          category,
          policy_version_id: policyVersionId,
          granted,
          granted_at: granted ? now : null,
          withdrawn_at: granted ? null : now,
          actor_user_id: userId,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update consent');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        userId: data.user_id as string,
        category: data.category as ConsentCategory,
        policyVersionId: (data.policy_version_id as string) ?? null,
        granted: Boolean(data.granted),
        grantedAt: (data.granted_at as string) ?? null,
        withdrawnAt: (data.withdrawn_at as string) ?? null,
        actorUserId: data.actor_user_id as string,
        createdAt: data.created_at as string,
      };
    }

    const db = getSyntheticDb();
    const record: ConsentRecord = {
      id: `c-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      userId,
      category,
      policyVersionId,
      granted,
      grantedAt: granted ? now : null,
      withdrawnAt: granted ? null : now,
      actorUserId: userId,
      createdAt: now,
    };
    db.consents.unshift(record);
    db.auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId: userId,
      actorName: db.users.find((u) => u.id === userId)?.fullName ?? 'Member',
      action: granted ? 'consent.granted' : 'consent.withdrawn',
      entityType: 'consents',
      entityId: category,
      metadata: { category, granted },
      createdAt: now,
    });
    return record;
  },

  async getAuditLogs(clubId: string | null, role: Exclude<AppRole, 'public'>): Promise<AuditLogEntry[]> {
    if (role !== 'club_admin' && role !== 'super_admin') {
      throw new Error('Access denied: Audit logs are restricted to administrators.');
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
      query = role === 'super_admin' ? query.is('club_id', null) : query.eq('club_id', clubId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        id: row.id as string,
        clubId: (row.club_id as string) ?? null,
        actorUserId: (row.actor_user_id as string) ?? null,
        actorName: 'Authorised Actor',
        action: row.action as string,
        entityType: row.entity_type as string,
        entityId: (row.entity_id as string) ?? null,
        metadata: (row.metadata_json as Record<string, string | number | boolean>) ?? {},
        createdAt: row.created_at as string,
      }));
    }

    const db = getSyntheticDb();
    if (role === 'super_admin') {
      return db.auditLogs.filter((l) => l.clubId === null);
    }
    return db.auditLogs.filter((l) => l.clubId === clubId);
  },

  async getDataRequests(
    clubId: string,
    userId: string,
    role: Exclude<AppRole, 'public'>,
  ): Promise<DataRequest[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('data_requests').select('*').eq('club_id', clubId).order('created_at', { ascending: false });
      if (role !== 'club_admin') {
        query = query.eq('user_id', userId);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: r.id as string,
        clubId: r.club_id as string,
        userId: r.user_id as string,
        requestType: r.request_type as DataRequest['requestType'],
        status: r.status as DataRequest['status'],
        reason: (r.reason as string) ?? '',
        createdAt: r.created_at as string,
      }));
    }

    const db = getSyntheticDb();
    return db.dataRequests.filter((r) => {
      if (r.clubId !== clubId) return false;
      return role === 'club_admin' ? true : r.userId === userId;
    });
  },

  async submitDataRequest(clubId: string, userId: string, input: DataRequestInput): Promise<DataRequest> {
    const now = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('data_requests')
        .insert({
          club_id: clubId,
          user_id: userId,
          request_type: input.requestType,
          reason: input.reason,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to submit data request');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        userId: data.user_id as string,
        requestType: data.request_type as DataRequest['requestType'],
        status: data.status as DataRequest['status'],
        reason: (data.reason as string) ?? '',
        createdAt: data.created_at as string,
      };
    }

    const db = getSyntheticDb();
    const req: DataRequest = {
      id: `dr-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      userId,
      requestType: input.requestType,
      status: input.requestType === 'export' ? 'completed' : 'pending',
      reason: input.reason,
      createdAt: now,
    };
    db.dataRequests.unshift(req);
    db.auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId: userId,
      actorName: db.users.find((u) => u.id === userId)?.fullName ?? 'Member',
      action: `data_request.${input.requestType}`,
      entityType: 'data_requests',
      entityId: req.id,
      metadata: { requestType: input.requestType },
      createdAt: now,
    });
    return req;
  },

  async resolveDataRequest(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    requestId: string,
    status: 'in_review' | 'completed' | 'rejected',
  ): Promise<DataRequest> {
    if (role !== 'club_admin') {
      throw new Error('Access denied: Club Admin role required to resolve data requests.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('data_requests')
        .update({ status, resolved_at: new Date().toISOString() })
        .eq('id', requestId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update data request');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        userId: data.user_id as string,
        requestType: data.request_type as DataRequest['requestType'],
        status: data.status as DataRequest['status'],
        reason: (data.reason as string) ?? '',
        createdAt: data.created_at as string,
      };
    }
    const db = getSyntheticDb();
    const req = db.dataRequests.find((r) => r.id === requestId && r.clubId === clubId);
    if (!req) throw new Error('Data request not found in this club.');
    req.status = status;
    db.auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId: null,
      actorName: 'Club Admin',
      action: `data_request.${status}`,
      entityType: 'data_requests',
      entityId: req.id,
      metadata: { status },
      createdAt: new Date().toISOString(),
    });
    return { ...req };
  },

  async buildPersonalExportPackage(clubId: string, userId: string): Promise<Record<string, unknown>> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.functions.invoke('export-user-data');
      if (!error && data) return data as Record<string, unknown>;
    }
    const db = getSyntheticDb();
    const user = db.users.find((u) => u.id === userId);
    const memberships = db.memberships.filter((m) => m.userId === userId && m.clubId === clubId);
    const consents = await this.getConsents(clubId, userId);
    const dataRequests = await this.getDataRequests(clubId, userId, 'customer');

    return {
      exportedAt: new Date().toISOString(),
      clubId,
      profile: user
        ? {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            preferredLanguage: user.preferredLanguage,
            accountStatus: user.accountStatus,
          }
        : null,
      clubMemberships: memberships.map((m) => ({
        clubName: m.clubName,
        role: m.role,
        isActive: m.isActive,
      })),
      consentHistory: consents.map((c) => ({
        category: c.category,
        granted: c.granted,
        grantedAt: c.grantedAt,
        withdrawnAt: c.withdrawnAt,
      })),
      dataRequests: dataRequests.map((r) => ({
        type: r.requestType,
        status: r.status,
        createdAt: r.createdAt,
      })),
    };
  },

  async getRetentionPolicies(clubId: string, role: Exclude<AppRole, 'public'>): Promise<RetentionPolicy[]> {
    if (role !== 'club_admin') {
      throw new Error('Access denied: Retention configuration requires Club Admin role.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('retention_policies').select('*').eq('club_id', clubId);
      if (error) throw new Error(error.message);
      return (data ?? []).map((rp) => ({
        id: rp.id as string,
        clubId: rp.club_id as string,
        dataCategory: rp.data_category as RetentionPolicy['dataCategory'],
        retainDays: rp.retain_days as number,
        autoPurgeImages: Boolean(rp.auto_purge_images),
      }));
    }
    return getSyntheticDb().retentionPolicies.filter((rp) => rp.clubId === clubId);
  },

  async updateRetentionPolicy(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    dataCategory: RetentionPolicy['dataCategory'],
    retainDays: number,
    autoPurgeImages: boolean,
  ): Promise<RetentionPolicy> {
    if (role !== 'club_admin') {
      throw new Error('Access denied: Club Admin required.');
    }
    if (retainDays < 30) {
      throw new Error('Retention period must be at least 30 days.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('retention_policies')
        .upsert(
          {
            club_id: clubId,
            data_category: dataCategory,
            retain_days: retainDays,
            auto_purge_images: autoPurgeImages,
          },
          { onConflict: 'club_id,data_category' },
        )
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update retention policy');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        dataCategory: data.data_category as RetentionPolicy['dataCategory'],
        retainDays: Number(data.retain_days),
        autoPurgeImages: Boolean(data.auto_purge_images),
      };
    }
    const db = getSyntheticDb();
    const existing = db.retentionPolicies.find(
      (rp) => rp.clubId === clubId && rp.dataCategory === dataCategory,
    );
    if (existing) {
      existing.retainDays = retainDays;
      existing.autoPurgeImages = autoPurgeImages;
      return { ...existing };
    }
    const created: RetentionPolicy = {
      id: `rp-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      dataCategory,
      retainDays,
      autoPurgeImages,
    };
    db.retentionPolicies.push(created);
    return created;
  },

  async updateSupportTicketStatus(
    role: Exclude<AppRole, 'public'>,
    ticketId: string,
    status: SupportTicket['status'],
    clubId: string | null = null,
  ): Promise<SupportTicket> {
    if (role !== 'super_admin' && role !== 'club_admin') {
      throw new Error('Access denied: Administrator role required to update tickets.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('support_tickets').update({ status }).eq('id', ticketId);
      if (role === 'club_admin' && clubId) {
        query = query.eq('club_id', clubId);
      }
      const { data, error } = await query.select('*').single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update ticket status');
      return {
        id: data.id as string,
        clubId: (data.club_id as string) ?? null,
        userId: data.user_id as string,
        category: data.category as SupportTicket['category'],
        subject: data.subject as string,
        message: '',
        status: data.status as SupportTicket['status'],
        priority: data.priority as SupportTicket['priority'],
        createdAt: data.created_at as string,
      };
    }
    const ticket = getSyntheticDb().supportTickets.find(
      (t) => t.id === ticketId && (role === 'super_admin' || t.clubId === clubId),
    );
    if (!ticket) throw new Error('Support ticket not found');
    ticket.status = status;
    return { ...ticket };
  },

  async getSupportTickets(
    clubId: string | null,
    userId: string,
    role: Exclude<AppRole, 'public'>,
  ): Promise<SupportTicket[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
      if (role === 'club_admin' && clubId) {
        query = query.eq('club_id', clubId);
      } else if (role !== 'super_admin') {
        query = query.eq('user_id', userId);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((t) => ({
        id: t.id as string,
        clubId: (t.club_id as string) ?? null,
        userId: t.user_id as string,
        category: t.category as SupportTicket['category'],
        subject: t.subject as string,
        message: '',
        status: t.status as SupportTicket['status'],
        priority: t.priority as SupportTicket['priority'],
        createdAt: t.created_at as string,
      }));
    }

    const db = getSyntheticDb();
    return db.supportTickets.filter((t) => {
      if (role === 'super_admin') return true;
      if (role === 'club_admin') return t.clubId === clubId;
      return t.userId === userId && (!clubId || t.clubId === clubId);
    });
  },

  async createSupportTicket(
    clubId: string | null,
    userId: string,
    input: SupportTicketInput,
  ): Promise<SupportTicket> {
    const now = new Date().toISOString();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('support_tickets')
        .insert({
          club_id: clubId,
          user_id: userId,
          category: input.category,
          priority: input.priority,
          subject: input.subject,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create ticket');
      return {
        id: data.id as string,
        clubId: (data.club_id as string) ?? null,
        userId: data.user_id as string,
        category: data.category as SupportTicket['category'],
        subject: data.subject as string,
        message: input.message,
        status: data.status as SupportTicket['status'],
        priority: data.priority as SupportTicket['priority'],
        createdAt: data.created_at as string,
      };
    }

    const db = getSyntheticDb();
    const ticket: SupportTicket = {
      id: `st-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      userId,
      category: input.category,
      subject: input.subject,
      message: input.message,
      status: 'open',
      priority: input.priority,
      createdAt: now,
    };
    db.supportTickets.unshift(ticket);
    return ticket;
  },
};
