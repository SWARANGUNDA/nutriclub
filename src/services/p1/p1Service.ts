import { getSupabaseClient } from '@/lib/supabase';
import { getSyntheticDb } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import {
  calculateBmi,
  calculateCommissionPaise,
  calculateSaleTotalPaise,
  rupeesToPaise,
} from '@/services/p1/p1Math';
import { p4Service } from '@/services/p4/p4Service';
import type { AppRole } from '@/types/domain';
import type {
  AttendanceRecord,
  BodyMeasurements,
  BodyReport,
  CoachFollowUp,
  CoachRecord,
  CommissionRecord,
  CommissionRule,
  CustomerRecord,
  ExpenseRecord,
  MembershipPlan,
  MembershipRecord,
  PayoutRecord,
  ProductBatch,
  ProductItem,
  SaleRecord,
} from '@/types/p1';
import type {
  BodyReportInput,
  CustomerCreateInput,
  ExpenseCreateInput,
  MembershipPlanInput,
  SaleCreateInput,
} from '@/schemas/p1';

function assertClubAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin') {
    throw new Error('Access denied: Confidential club operation requires Club Admin role.');
  }
}

function hasCoachHealthConsent(clubId: string, customerUserId: string): boolean {
  const consents = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === customerUserId && c.category === 'coach_health_access',
  );
  if (consents.length === 0) return false;
  const latest = [...consents].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
}

function mapReportRow(row: Record<string, unknown>, customerNameMap?: Map<string, string>): BodyReport {
  const rawMeas = Array.isArray(row.report_measurements)
    ? (row.report_measurements[0] as Record<string, unknown> | undefined)
    : (row.report_measurements as Record<string, unknown> | undefined);
  const rawRevs = (row.report_revisions as Array<Record<string, unknown>> | undefined) ?? [];

  const toMeas = (obj: Record<string, unknown> | undefined): BodyMeasurements => ({
    weightKg: Number(obj?.weight_kg ?? 0),
    heightCm: Number(obj?.height_cm ?? 0),
    bmi: Number(obj?.bmi ?? 0),
    bodyFatPct: Number(obj?.body_fat_pct ?? 0),
    visceralFat: Number(obj?.visceral_fat ?? 0),
    subcutaneousFatPct: Number(obj?.subcutaneous_fat_pct ?? 0),
    bmrKcal: Number(obj?.bmr_kcal ?? 0),
    metabolicAge: Number(obj?.metabolic_age ?? 0),
    skeletalMusclePct: Number(obj?.skeletal_muscle_pct ?? 0),
  });

  return {
    id: row.id as string,
    clubId: row.club_id as string,
    customerId: row.customer_id as string,
    measuredAt: (row.measured_at as string) ?? new Date().toISOString(),
    reportType: row.report_type as BodyReport['reportType'],
    source: row.source as BodyReport['source'],
    deviceModel: (row.device_model as string) ?? 'BIA Scale',
    recordedBy: customerNameMap?.get(row.recorded_by as string) ?? 'Authorised Staff',
    validationStatus: row.validation_status as BodyReport['validationStatus'],
    measurements: toMeas(rawMeas),
    revisions: rawRevs.map((rev) => ({
      id: rev.id as string,
      editedBy: (rev.edited_by as string) ?? 'Club Admin',
      editedAt: (rev.created_at as string) ?? new Date().toISOString(),
      reason: (rev.reason as string) ?? '',
      previousValues: toMeas(rev.previous_values_json as Record<string, unknown> | undefined),
      newValues: toMeas(rev.new_values_json as Record<string, unknown> | undefined),
    })),
  };
}

export const p1Service = {
  // ---- Customers ----
  async listCustomers(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
  ): Promise<CustomerRecord[]> {
    if (role === 'super_admin') {
      throw new Error('Access denied: Super Admin cannot access club customer records.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('customers')
        .select('*, profiles(full_name, phone, preferred_language), customer_preferences(dietary_preference, allergies_json, medical_flags_json)')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => {
        const prof = row.profiles as unknown as { full_name?: string; phone?: string; preferred_language?: string } | null;
        const prefsRaw = row.customer_preferences as unknown;
        const prefs = Array.isArray(prefsRaw) ? prefsRaw[0] : (prefsRaw as { dietary_preference?: string; allergies_json?: string[]; medical_flags_json?: string[] } | null);
        return {
          id: row.id as string,
          clubId: row.club_id as string,
          userId: row.user_id as string,
          fullName: prof?.full_name ?? 'Member',
          email: '',
          phone: prof?.phone ?? '',
          preferredLanguage: (prof?.preferred_language as CustomerRecord['preferredLanguage']) ?? 'en',
          customerCode: row.customer_code as string,
          assignedCoachId: (row.assigned_coach_id as string) ?? null,
          gender: (row.gender as CustomerRecord['gender']) ?? 'prefer_not_to_say',
          birthYear: (row.birth_year as number) ?? 1995,
          heightCm: Number(row.height_cm ?? 165),
          wellnessGoal: row.wellness_goal as CustomerRecord['wellnessGoal'],
          dietaryPreference: prefs?.dietary_preference ?? 'Vegetarian',
          allergies: Array.isArray(prefs?.allergies_json) ? prefs.allergies_json : [],
          medicalFlags: Array.isArray(prefs?.medical_flags_json) ? prefs.medical_flags_json : [],
          status: row.status as CustomerRecord['status'],
          nextCheckupDate: (row.next_checkup_date as string) ?? null,
        };
      });
    }
    const store = getP1Store();
    if (role === 'club_admin') {
      return store.customers.filter((c) => c.clubId === clubId);
    }
    if (role === 'coach') {
      const coach = store.coaches.find((co) => co.clubId === clubId && co.userId === actorUserId);
      if (!coach) return [];
      return store.customers.filter((c) => c.clubId === clubId && c.assignedCoachId === coach.id);
    }
    return store.customers.filter((c) => c.clubId === clubId && c.userId === actorUserId);
  },

  async createCustomer(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: CustomerCreateInput,
  ): Promise<CustomerRecord> {
    assertClubAdmin(role);
    const quota = await p4Service.checkClubQuotaStatus(clubId);
    if (quota.warningLevel === 'exceeded') {
      throw new Error(
        `Customer limit reached (${quota.customersUsed}/${quota.customerLimit}). Upgrade your club SaaS plan to add more members.`,
      );
    }

    const supabase = getSupabaseClient();
    if (supabase) {
      // Live Supabase requires an existing auth/profile user_id for customers.user_id.
      // Create/link via invited user profile lookup by club_members or require invite flow.
      const { count: existingCount } = await supabase
        .from('customers')
        .select('id', { count: 'exact', head: true })
        .eq('club_id', clubId);
      const nextCode = `SVH-M${100 + Number(existingCount ?? 0) + 1}`;
      const { data: created, error } = await supabase
        .from('customers')
        .insert({
          club_id: clubId,
          customer_code: nextCode,
          assigned_coach_id: input.assignedCoachId || null,
          gender: input.gender,
          birth_year: input.birthYear,
          height_cm: input.heightCm,
          wellness_goal: input.wellnessGoal,
          status: 'trial',
        })
        .select('*')
        .single();
      if (error || !created) {
        throw new Error(
          error?.message ??
            'Member must first register an account (or be invited via Supabase Auth) before linking a customer record.',
        );
      }
      return {
        id: created.id as string,
        clubId,
        userId: created.user_id as string,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        preferredLanguage: input.preferredLanguage,
        customerCode: created.customer_code as string,
        assignedCoachId: (created.assigned_coach_id as string) ?? null,
        gender: input.gender,
        birthYear: input.birthYear,
        heightCm: input.heightCm,
        wellnessGoal: input.wellnessGoal,
        dietaryPreference: input.dietaryPreference,
        allergies: [],
        medicalFlags: [],
        status: 'trial',
        nextCheckupDate: null,
      };
    }

    const store = getP1Store();
    const nextCode = `SVH-M${100 + store.customers.length + 1}`;
    const record: CustomerRecord = {
      id: `cust-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      userId: `u-${crypto.randomUUID().slice(0, 8)}`,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      preferredLanguage: input.preferredLanguage,
      customerCode: nextCode,
      assignedCoachId: input.assignedCoachId || null,
      gender: input.gender,
      birthYear: input.birthYear,
      heightCm: input.heightCm,
      wellnessGoal: input.wellnessGoal,
      dietaryPreference: input.dietaryPreference,
      allergies: [],
      medicalFlags: [],
      status: 'trial',
      nextCheckupDate: null,
    };
    store.customers.unshift(record);
    return record;
  },

  async updateCustomer(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    customerId: string,
    patch: Partial<Pick<CustomerRecord, 'assignedCoachId' | 'status' | 'wellnessGoal' | 'nextCheckupDate'>>,
  ): Promise<CustomerRecord> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.assignedCoachId !== undefined) dbPatch.assigned_coach_id = patch.assignedCoachId;
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.wellnessGoal !== undefined) dbPatch.wellness_goal = patch.wellnessGoal;
      if (patch.nextCheckupDate !== undefined) dbPatch.next_checkup_date = patch.nextCheckupDate;
      const { data, error } = await supabase
        .from('customers')
        .update(dbPatch)
        .eq('id', customerId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update customer');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        userId: data.user_id as string,
        fullName: 'Member',
        email: '',
        phone: '',
        preferredLanguage: 'en',
        customerCode: data.customer_code as string,
        assignedCoachId: (data.assigned_coach_id as string) ?? null,
        gender: (data.gender as CustomerRecord['gender']) ?? 'prefer_not_to_say',
        birthYear: Number(data.birth_year ?? 1995),
        heightCm: Number(data.height_cm ?? 165),
        wellnessGoal: data.wellness_goal as CustomerRecord['wellnessGoal'],
        dietaryPreference: 'Vegetarian',
        allergies: [],
        medicalFlags: [],
        status: data.status as CustomerRecord['status'],
        nextCheckupDate: (data.next_checkup_date as string) ?? null,
      };
    }
    const cust = getP1Store().customers.find((c) => c.id === customerId && c.clubId === clubId);
    if (!cust) throw new Error('Customer not found');
    if (patch.assignedCoachId !== undefined) cust.assignedCoachId = patch.assignedCoachId;
    if (patch.status !== undefined) cust.status = patch.status;
    if (patch.wellnessGoal !== undefined) cust.wellnessGoal = patch.wellnessGoal;
    if (patch.nextCheckupDate !== undefined) cust.nextCheckupDate = patch.nextCheckupDate;
    return { ...cust };
  },

  // ---- Coaches & Follow-ups ----
  async listCoaches(clubId: string, role: Exclude<AppRole, 'public'>): Promise<CoachRecord[]> {
    if (role === 'super_admin' || role === 'customer') {
      throw new Error('Access denied: Coach directory unavailable for this role.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('coaches')
        .select('*, profiles(full_name)')
        .eq('club_id', clubId)
        .order('hierarchy_level', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => {
        const prof = row.profiles as unknown as { full_name?: string } | null;
        return {
          id: row.id as string,
          clubId: row.club_id as string,
          userId: row.user_id as string,
          fullName: prof?.full_name ?? 'Coach',
          email: '',
          coachCode: row.coach_code as string,
          uplineCoachId: (row.upline_coach_id as string) ?? null,
          hierarchyLevel: Number(row.hierarchy_level ?? 1),
          canRecordAttendance: Boolean(row.can_record_attendance),
          canAddReports: Boolean(row.can_add_reports),
          status: row.status as CoachRecord['status'],
        };
      });
    }
    return getP1Store().coaches.filter((c) => c.clubId === clubId);
  },

  async toggleCoachPermission(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    coachId: string,
    field: 'canRecordAttendance' | 'canAddReports',
  ): Promise<CoachRecord> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const col = field === 'canRecordAttendance' ? 'can_record_attendance' : 'can_add_reports';
      const { data: current, error: getErr } = await supabase
        .from('coaches')
        .select('*')
        .eq('id', coachId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !current) throw new Error(getErr?.message ?? 'Coach not found');
      const nextVal = !current[col];
      const { data, error } = await supabase
        .from('coaches')
        .update({ [col]: nextVal })
        .eq('id', coachId)
        .eq('club_id', clubId)
        .select('*, profiles(full_name)')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update permission');
      const prof = data.profiles as unknown as { full_name?: string } | null;
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        userId: data.user_id as string,
        fullName: prof?.full_name ?? 'Coach',
        email: '',
        coachCode: data.coach_code as string,
        uplineCoachId: (data.upline_coach_id as string) ?? null,
        hierarchyLevel: Number(data.hierarchy_level ?? 1),
        canRecordAttendance: Boolean(data.can_record_attendance),
        canAddReports: Boolean(data.can_add_reports),
        status: data.status as CoachRecord['status'],
      };
    }
    const coach = getP1Store().coaches.find((c) => c.id === coachId && c.clubId === clubId);
    if (!coach) throw new Error('Coach not found');
    coach[field] = !coach[field];
    return { ...coach };
  },

  async listCoachFollowUps(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
  ): Promise<CoachFollowUp[]> {
    if (role !== 'coach' && role !== 'club_admin') throw new Error('Access denied');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('coach_follow_ups')
        .select('*, customers(profiles(full_name))')
        .eq('club_id', clubId)
        .order('due_date', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => {
        const cust = row.customers as unknown as { profiles?: { full_name?: string } } | null;
        return {
          id: row.id as string,
          clubId: row.club_id as string,
          coachId: row.coach_id as string,
          customerId: row.customer_id as string,
          customerName: cust?.profiles?.full_name ?? 'Member',
          dueDate: row.due_date as string,
          note: row.note as string,
          completed: Boolean(row.completed),
        };
      });
    }
    const store = getP1Store();
    if (role === 'club_admin') return store.coachFollowUps.filter((f) => f.clubId === clubId);
    const coach = store.coaches.find((c) => c.clubId === clubId && c.userId === actorUserId);
    if (!coach) return [];
    return store.coachFollowUps.filter((f) => f.clubId === clubId && f.coachId === coach.id);
  },

  async addCoachFollowUp(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerId: string,
    dueDate: string,
    note: string,
  ): Promise<CoachFollowUp> {
    if (role !== 'coach' && role !== 'club_admin') throw new Error('Access denied');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: coach } = await supabase
        .from('coaches')
        .select('id')
        .eq('club_id', clubId)
        .eq('user_id', actorUserId)
        .limit(1)
        .maybeSingle();
      if (!coach) throw new Error('Coach record not found');
      const { data, error } = await supabase
        .from('coach_follow_ups')
        .insert({
          club_id: clubId,
          coach_id: coach.id as string,
          customer_id: customerId,
          due_date: dueDate,
          note: note.trim(),
        })
        .select('*, customers(profiles(full_name))')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to add follow-up');
      const cust = data.customers as unknown as { profiles?: { full_name?: string } } | null;
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        coachId: data.coach_id as string,
        customerId: data.customer_id as string,
        customerName: cust?.profiles?.full_name ?? 'Member',
        dueDate: data.due_date as string,
        note: data.note as string,
        completed: Boolean(data.completed),
      };
    }
    const store = getP1Store();
    const coach =
      store.coaches.find((c) => c.clubId === clubId && c.userId === actorUserId) ??
      store.coaches.find((c) => c.clubId === clubId);
    const customer = store.customers.find((c) => c.id === customerId && c.clubId === clubId);
    if (!coach || !customer) throw new Error('Coach or customer not found');
    const item: CoachFollowUp = {
      id: `cfu-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      coachId: coach.id,
      customerId,
      customerName: customer.fullName,
      dueDate,
      note: note.trim(),
      completed: false,
    };
    store.coachFollowUps.unshift(item);
    return item;
  },

  async toggleCoachFollowUp(clubId: string, followUpId: string): Promise<CoachFollowUp> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('coach_follow_ups')
        .select('*')
        .eq('id', followUpId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Follow-up not found');
      const { data, error } = await supabase
        .from('coach_follow_ups')
        .update({ completed: !curr.completed })
        .eq('id', followUpId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to toggle follow-up');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        coachId: data.coach_id as string,
        customerId: data.customer_id as string,
        customerName: 'Member',
        dueDate: data.due_date as string,
        note: data.note as string,
        completed: Boolean(data.completed),
      };
    }
    const item = getP1Store().coachFollowUps.find((f) => f.id === followUpId && f.clubId === clubId);
    if (!item) throw new Error('Follow-up not found');
    item.completed = !item.completed;
    return { ...item };
  },

  // ---- Memberships ----
  async listMembershipPlans(clubId: string): Promise<MembershipPlan[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('membership_plans')
        .select('*')
        .eq('club_id', clubId)
        .order('price_paise', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        id: p.id as string,
        clubId: p.club_id as string,
        name: p.name as string,
        planType: p.plan_type as MembershipPlan['planType'],
        pricePaise: Number(p.price_paise),
        durationDays: Number(p.duration_days),
        f1Servings: Number(p.f1_servings),
        afreshServings: Number(p.afresh_servings),
        allowCarryForward: Boolean(p.allow_carry_forward),
        isActive: Boolean(p.is_active),
      }));
    }
    return getP1Store().membershipPlans.filter((p) => p.clubId === clubId);
  },

  async createMembershipPlan(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: MembershipPlanInput,
  ): Promise<MembershipPlan> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('membership_plans')
        .insert({
          club_id: clubId,
          name: input.name,
          plan_type: input.planType,
          price_paise: rupeesToPaise(input.priceRupees),
          duration_days: input.durationDays,
          f1_servings: input.f1Servings,
          afresh_servings: input.afreshServings,
          allow_carry_forward: input.allowCarryForward,
          is_active: true,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create plan');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        name: data.name as string,
        planType: data.plan_type as MembershipPlan['planType'],
        pricePaise: Number(data.price_paise),
        durationDays: Number(data.duration_days),
        f1Servings: Number(data.f1_servings),
        afreshServings: Number(data.afresh_servings),
        allowCarryForward: Boolean(data.allow_carry_forward),
        isActive: Boolean(data.is_active),
      };
    }
    const plan: MembershipPlan = {
      id: `plan-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      name: input.name,
      planType: input.planType,
      pricePaise: rupeesToPaise(input.priceRupees),
      durationDays: input.durationDays,
      f1Servings: input.f1Servings,
      afreshServings: input.afreshServings,
      allowCarryForward: input.allowCarryForward,
      isActive: true,
    };
    getP1Store().membershipPlans.push(plan);
    return plan;
  },

  async toggleMembershipPlanActive(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    planId: string,
  ): Promise<MembershipPlan> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('membership_plans')
        .select('*')
        .eq('id', planId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Plan not found');
      const { data, error } = await supabase
        .from('membership_plans')
        .update({ is_active: !curr.is_active })
        .eq('id', planId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update plan');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        name: data.name as string,
        planType: data.plan_type as MembershipPlan['planType'],
        pricePaise: Number(data.price_paise),
        durationDays: Number(data.duration_days),
        f1Servings: Number(data.f1_servings),
        afreshServings: Number(data.afresh_servings),
        allowCarryForward: Boolean(data.allow_carry_forward),
        isActive: Boolean(data.is_active),
      };
    }
    const plan = getP1Store().membershipPlans.find((p) => p.id === planId && p.clubId === clubId);
    if (!plan) throw new Error('Membership plan not found');
    plan.isActive = !plan.isActive;
    return { ...plan };
  },

  async listMemberships(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<MembershipRecord[]> {
    if (role === 'super_admin') throw new Error('Access denied');
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('memberships')
        .select('*, membership_plans(name)')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });
      if (customerIdFilter) {
        query = query.eq('customer_id', customerIdFilter);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((m) => {
        const plan = m.membership_plans as unknown as { name?: string } | null;
        return {
          id: m.id as string,
          clubId: m.club_id as string,
          customerId: m.customer_id as string,
          planId: m.plan_id as string,
          planName: plan?.name ?? 'Club Membership',
          status: m.status as MembershipRecord['status'],
          startsOn: m.starts_on as string,
          endsOn: m.ends_on as string,
          f1Total: Number(m.f1_total),
          f1Remaining: Number(m.f1_remaining),
          afreshTotal: Number(m.afresh_total),
          afreshRemaining: Number(m.afresh_remaining),
          paymentStatus: m.payment_status as MembershipRecord['paymentStatus'],
        };
      });
    }
    const store = getP1Store();
    const visibleCustomers = await this.listCustomers(clubId, actorUserId, role);
    const allowedIds = new Set(visibleCustomers.map((c) => c.id));
    return store.memberships.filter(
      (m) =>
        m.clubId === clubId &&
        allowedIds.has(m.customerId) &&
        (!customerIdFilter || m.customerId === customerIdFilter),
    );
  },

  async activateMembership(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    customerId: string,
    planId: string,
    paymentStatus: 'paid' | 'pending' = 'paid',
  ): Promise<MembershipRecord> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: plan, error: pErr } = await supabase
        .from('membership_plans')
        .select('*')
        .eq('id', planId)
        .eq('club_id', clubId)
        .single();
      if (pErr || !plan) throw new Error(pErr?.message ?? 'Membership plan not found');
      const startsOn = new Date();
      const endsOn = new Date(startsOn);
      endsOn.setDate(endsOn.getDate() + Number(plan.duration_days));
      const { data, error } = await supabase
        .from('memberships')
        .insert({
          club_id: clubId,
          customer_id: customerId,
          plan_id: planId,
          status: 'active',
          starts_on: startsOn.toISOString().slice(0, 10),
          ends_on: endsOn.toISOString().slice(0, 10),
          f1_total: Number(plan.f1_servings),
          f1_remaining: Number(plan.f1_servings),
          afresh_total: Number(plan.afresh_servings),
          afresh_remaining: Number(plan.afresh_servings),
          payment_status: paymentStatus,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to activate membership');
      return {
        id: data.id as string,
        clubId,
        customerId,
        planId,
        planName: plan.name as string,
        status: 'active',
        startsOn: data.starts_on as string,
        endsOn: data.ends_on as string,
        f1Total: Number(data.f1_total),
        f1Remaining: Number(data.f1_remaining),
        afreshTotal: Number(data.afresh_total),
        afreshRemaining: Number(data.afresh_remaining),
        paymentStatus,
      };
    }

    const store = getP1Store();
    const plan = store.membershipPlans.find((p) => p.id === planId && p.clubId === clubId);
    if (!plan) throw new Error('Membership plan not found in this club.');

    const startsOn = new Date();
    const endsOn = new Date(startsOn);
    endsOn.setDate(endsOn.getDate() + plan.durationDays);

    const record: MembershipRecord = {
      id: `mem-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      customerId,
      planId: plan.id,
      planName: plan.name,
      status: 'active',
      startsOn: startsOn.toISOString().slice(0, 10),
      endsOn: endsOn.toISOString().slice(0, 10),
      f1Total: plan.f1Servings,
      f1Remaining: plan.f1Servings,
      afreshTotal: plan.afreshServings,
      afreshRemaining: plan.afreshServings,
      paymentStatus,
    };
    store.memberships.unshift(record);
    return record;
  },

  async adjustMembership(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    membershipId: string,
    patch: { f1Delta: number; afreshDelta: number; daysDelta: number; status?: MembershipRecord['status']; reason: string },
  ): Promise<MembershipRecord> {
    assertClubAdmin(role);
    if (patch.reason.trim().length < 4) throw new Error('Reason required (min 4 characters).');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('memberships')
        .select('*, membership_plans(name)')
        .eq('id', membershipId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Membership not found');
      const endDate = new Date(curr.ends_on as string);
      endDate.setDate(endDate.getDate() + patch.daysDelta);
      const nextF1 = Math.max(0, Number(curr.f1_remaining) + patch.f1Delta);
      const nextAfresh = Math.max(0, Number(curr.afresh_remaining) + patch.afreshDelta);
      const { data, error } = await supabase
        .from('memberships')
        .update({
          f1_remaining: nextF1,
          afresh_remaining: nextAfresh,
          ends_on: endDate.toISOString().slice(0, 10),
          status: patch.status ?? (curr.status as string),
        })
        .eq('id', membershipId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to adjust membership');
      await supabase.from('membership_adjustments').insert({
        club_id: clubId,
        membership_id: membershipId,
        adjusted_by: actorUserId,
        f1_delta: patch.f1Delta,
        afresh_delta: patch.afreshDelta,
        days_delta: patch.daysDelta,
        reason: patch.reason.trim(),
      });
      const plan = curr.membership_plans as unknown as { name?: string } | null;
      return {
        id: data.id as string,
        clubId,
        customerId: data.customer_id as string,
        planId: data.plan_id as string,
        planName: plan?.name ?? 'Membership',
        status: data.status as MembershipRecord['status'],
        startsOn: data.starts_on as string,
        endsOn: data.ends_on as string,
        f1Total: Number(data.f1_total),
        f1Remaining: Number(data.f1_remaining),
        afreshTotal: Number(data.afresh_total),
        afreshRemaining: Number(data.afresh_remaining),
        paymentStatus: data.payment_status as MembershipRecord['paymentStatus'],
      };
    }

    const mem = getP1Store().memberships.find((m) => m.id === membershipId && m.clubId === clubId);
    if (!mem) throw new Error('Membership not found');
    mem.f1Remaining = Math.max(0, mem.f1Remaining + patch.f1Delta);
    mem.afreshRemaining = Math.max(0, mem.afreshRemaining + patch.afreshDelta);
    const endDate = new Date(mem.endsOn);
    endDate.setDate(endDate.getDate() + patch.daysDelta);
    mem.endsOn = endDate.toISOString().slice(0, 10);
    if (patch.status) mem.status = patch.status;
    getSyntheticDb().auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId,
      actorName: 'Club Admin',
      action: 'membership.adjusted',
      entityType: 'memberships',
      entityId: mem.id,
      metadata: { f1Delta: patch.f1Delta, afreshDelta: patch.afreshDelta, daysDelta: patch.daysDelta },
      createdAt: new Date().toISOString(),
    });
    return { ...mem };
  },

  // ---- Atomic Attendance & Serving Deduction ----
  async listAttendance(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<AttendanceRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('attendance')
        .select('*')
        .eq('club_id', clubId)
        .order('checked_in_at', { ascending: false });
      if (customerIdFilter) {
        query = query.eq('customer_id', customerIdFilter);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => ({
        id: a.id as string,
        clubId: a.club_id as string,
        customerId: a.customer_id as string,
        membershipId: a.membership_id as string,
        checkInDate: a.check_in_date as string,
        checkedInAt: a.checked_in_at as string,
        method: a.method as AttendanceRecord['method'],
        recordedBy: a.recorded_by as string,
        status: a.status as AttendanceRecord['status'],
        f1Deducted: 1,
        afreshDeducted: 1,
        notes: (a.notes as string) ?? '',
      }));
    }
    const visibleCustomers = await this.listCustomers(clubId, actorUserId, role);
    const allowedIds = new Set(visibleCustomers.map((c) => c.id));
    return getP1Store()
      .attendance.filter(
        (a) =>
          a.clubId === clubId &&
          allowedIds.has(a.customerId) &&
          (!customerIdFilter || a.customerId === customerIdFilter),
      )
      .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt));
  },

  async recordAttendance(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerId: string,
    method: 'qr' | 'manual',
    f1Count = 1,
    afreshCount = 1,
    checkInDateOverride?: string,
  ): Promise<AttendanceRecord> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('record_attendance_and_deduct_serving', {
        p_club_id: clubId,
        p_customer_id: customerId,
        p_method: method,
        p_f1_count: f1Count,
        p_afresh_count: afreshCount,
      });
      if (error) throw new Error(error.message);
      return {
        id: data as string,
        clubId,
        customerId,
        membershipId: '',
        checkInDate: checkInDateOverride ?? new Date().toISOString().slice(0, 10),
        checkedInAt: new Date().toISOString(),
        method,
        recordedBy: actorUserId,
        status: 'present',
        f1Deducted: f1Count,
        afreshDeducted: afreshCount,
        notes: 'Recorded via PostgreSQL atomic transaction',
      };
    }

    const store = getP1Store();
    const customer = store.customers.find((c) => c.id === customerId && c.clubId === clubId);
    if (!customer) throw new Error('Customer not found in this club.');

    if (role === 'super_admin') throw new Error('Super Admin cannot record club attendance.');
    if (role === 'customer') {
      if (customer.userId !== actorUserId || method !== 'qr') {
        throw new Error('Customers may only perform their own authenticated QR check-in.');
      }
    }
    if (role === 'coach') {
      const coach = store.coaches.find((co) => co.clubId === clubId && co.userId === actorUserId);
      if (!coach || !coach.canRecordAttendance || customer.assignedCoachId !== coach.id) {
        throw new Error('Coach lacks attendance permission for this customer.');
      }
    }

    const today = checkInDateOverride ?? new Date().toISOString().slice(0, 10);
    const duplicate = store.attendance.some(
      (a) =>
        a.clubId === clubId &&
        a.customerId === customerId &&
        a.checkInDate === today &&
        a.status !== 'voided',
    );
    if (duplicate) {
      throw new Error(`Duplicate check-in blocked: attendance already recorded for ${today}.`);
    }

    const activeMembership = store.memberships.find(
      (m) =>
        m.clubId === clubId &&
        m.customerId === customerId &&
        m.status === 'active' &&
        today >= m.startsOn &&
        today <= m.endsOn,
    );
    if (!activeMembership) {
      throw new Error('No active membership within valid calendar dates.');
    }

    if (activeMembership.f1Remaining < f1Count || activeMembership.afreshRemaining < afreshCount) {
      throw new Error('Insufficient remaining Formula 1 or Afresh servings on membership.');
    }

    activeMembership.f1Remaining -= f1Count;
    activeMembership.afreshRemaining -= afreshCount;

    const record: AttendanceRecord = {
      id: `att-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      customerId,
      membershipId: activeMembership.id,
      checkInDate: today,
      checkedInAt: new Date().toISOString(),
      method,
      recordedBy: actorUserId,
      status: 'present',
      f1Deducted: f1Count,
      afreshDeducted: afreshCount,
      notes: method === 'qr' ? 'Authenticated QR check-in' : 'Authorised manual check-in',
    };
    store.attendance.unshift(record);

    getSyntheticDb().auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId,
      actorName: role,
      action: 'attendance.checked_in',
      entityType: 'attendance',
      entityId: record.id,
      metadata: { method, f1Deducted: f1Count, afreshDeducted: afreshCount },
      createdAt: record.checkedInAt,
    });

    return record;
  },

  async correctAttendance(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    attendanceId: string,
    status: 'corrected' | 'voided',
    reason: string,
  ): Promise<AttendanceRecord> {
    assertClubAdmin(role);
    if (reason.trim().length < 4) throw new Error('Correction reason is required (min 4 characters).');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('correct_attendance_record', {
        p_club_id: clubId,
        p_attendance_id: attendanceId,
        p_status: status,
        p_reason: reason.trim(),
      });
      if (error) throw new Error(error.message);
      return {
        id: attendanceId,
        clubId,
        customerId: '',
        membershipId: '',
        checkInDate: new Date().toISOString().slice(0, 10),
        checkedInAt: new Date().toISOString(),
        method: 'manual',
        recordedBy: actorUserId,
        status,
        f1Deducted: 0,
        afreshDeducted: 0,
        notes: `${status.toUpperCase()}: ${reason.trim()}`,
      };
    }

    const store = getP1Store();
    const record = store.attendance.find((a) => a.id === attendanceId && a.clubId === clubId);
    if (!record) throw new Error('Attendance record not found');
    if (record.status === 'voided') throw new Error('Attendance record is already voided.');

    if (status === 'voided') {
      const mem = store.memberships.find((m) => m.id === record.membershipId && m.clubId === clubId);
      if (mem) {
        mem.f1Remaining += record.f1Deducted;
        mem.afreshRemaining += record.afreshDeducted;
      }
    }
    record.status = status;
    record.notes = `${status.toUpperCase()}: ${reason.trim()}`;

    getSyntheticDb().auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId,
      actorName: 'Club Admin',
      action: `attendance.${status}`,
      entityType: 'attendance',
      entityId: record.id,
      metadata: { reason: reason.trim() },
      createdAt: new Date().toISOString(),
    });
    return { ...record };
  },

  // ---- Body Analysis Reports & Revisions ----
  async listBodyReports(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<BodyReport[]> {
    if (role === 'super_admin') {
      throw new Error('Access denied: Super Admin cannot access customer body composition records.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('body_reports')
        .select('*, report_measurements(*), report_revisions(*)')
        .eq('club_id', clubId)
        .order('measured_at', { ascending: false });
      if (customerIdFilter) {
        query = query.eq('customer_id', customerIdFilter);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => mapReportRow(row as Record<string, unknown>));
    }

    const store = getP1Store();
    const visibleCustomers = await this.listCustomers(clubId, actorUserId, role);

    const allowedIds = new Set(
      visibleCustomers
        .filter((c) => {
          if (role !== 'coach') return true;
          return hasCoachHealthConsent(clubId, c.userId);
        })
        .map((c) => c.id),
    );

    return store.bodyReports
      .filter(
        (r) =>
          r.clubId === clubId &&
          allowedIds.has(r.customerId) &&
          (!customerIdFilter || r.customerId === customerIdFilter),
      )
      .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
  },

  async createBodyReport(
    clubId: string,
    actorUserId: string,
    actorName: string,
    role: Exclude<AppRole, 'public'>,
    input: BodyReportInput,
    source: 'manual' | 'ocr_confirmed' = 'manual',
  ): Promise<BodyReport> {
    if (role !== 'club_admin' && role !== 'coach') {
      throw new Error('Only Club Admin or permitted Coach can record official body reports.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('confirm_body_report', {
        p_club_id: clubId,
        p_customer_id: input.customerId,
        p_report_type: input.reportType,
        p_source: source,
        p_device_model: input.deviceModel,
        p_weight_kg: input.weightKg,
        p_height_cm: input.heightCm,
        p_body_fat_pct: input.bodyFatPct,
        p_visceral_fat: input.visceralFat,
        p_subcutaneous_fat_pct: input.subcutaneousFatPct,
        p_bmr_kcal: input.bmrKcal,
        p_metabolic_age: input.metabolicAge,
        p_skeletal_muscle_pct: input.skeletalMusclePct,
      });
      if (error) throw new Error(error.message);
      return {
        id: data as string,
        clubId,
        customerId: input.customerId,
        measuredAt: new Date().toISOString(),
        reportType: input.reportType,
        source,
        deviceModel: input.deviceModel,
        recordedBy: actorName,
        validationStatus: 'confirmed',
        measurements: {
          weightKg: input.weightKg,
          heightCm: input.heightCm,
          bmi: calculateBmi(input.weightKg, input.heightCm),
          bodyFatPct: input.bodyFatPct,
          visceralFat: input.visceralFat,
          subcutaneousFatPct: input.subcutaneousFatPct,
          bmrKcal: input.bmrKcal,
          metabolicAge: input.metabolicAge,
          skeletalMusclePct: input.skeletalMusclePct,
        },
        revisions: [],
      };
    }

    const store = getP1Store();
    const customer = store.customers.find((c) => c.id === input.customerId && c.clubId === clubId);
    if (!customer) throw new Error('Customer not found in this club.');

    if (role === 'coach') {
      const coach = store.coaches.find((co) => co.clubId === clubId && co.userId === actorUserId);
      if (!coach || !coach.canAddReports || customer.assignedCoachId !== coach.id) {
        throw new Error('Coach is not authorised to add reports for this customer.');
      }
      if (!hasCoachHealthConsent(clubId, customer.userId)) {
        throw new Error('Customer has not granted Coach Health Access consent.');
      }
    }

    const bmi = calculateBmi(input.weightKg, input.heightCm);
    const report: BodyReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      customerId: input.customerId,
      measuredAt: new Date().toISOString(),
      reportType: input.reportType,
      source,
      deviceModel: input.deviceModel,
      recordedBy: actorName,
      validationStatus: 'confirmed',
      measurements: {
        weightKg: input.weightKg,
        heightCm: input.heightCm,
        bmi,
        bodyFatPct: input.bodyFatPct,
        visceralFat: input.visceralFat,
        subcutaneousFatPct: input.subcutaneousFatPct,
        bmrKcal: input.bmrKcal,
        metabolicAge: input.metabolicAge,
        skeletalMusclePct: input.skeletalMusclePct,
      },
      revisions: [],
    };
    store.bodyReports.unshift(report);
    return report;
  },

  async reviseBodyReport(
    clubId: string,
    reportId: string,
    actorName: string,
    role: Exclude<AppRole, 'public'>,
    updated: BodyMeasurements,
    reason: string,
  ): Promise<BodyReport> {
    assertClubAdmin(role);
    if (reason.trim().length < 4) {
      throw new Error('A clear revision reason is required when correcting historical measurements.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('revise_body_report', {
        p_club_id: clubId,
        p_report_id: reportId,
        p_weight_kg: updated.weightKg,
        p_body_fat_pct: updated.bodyFatPct,
        p_reason: reason.trim(),
      });
      if (error) throw new Error(error.message);
      const { data: refreshed } = await supabase
        .from('body_reports')
        .select('*, report_measurements(*), report_revisions(*)')
        .eq('id', reportId)
        .eq('club_id', clubId)
        .single();
      if (refreshed) return mapReportRow(refreshed as Record<string, unknown>);
      throw new Error('Report revised but could not reload.');
    }
    const store = getP1Store();
    const report = store.bodyReports.find((r) => r.id === reportId && r.clubId === clubId);
    if (!report) throw new Error('Report not found');

    const previous = { ...report.measurements };
    const nextBmi = calculateBmi(updated.weightKg, updated.heightCm);
    const nextValues = { ...updated, bmi: nextBmi };

    report.revisions.unshift({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      editedBy: actorName,
      editedAt: new Date().toISOString(),
      reason: reason.trim(),
      previousValues: previous,
      newValues: nextValues,
    });
    report.measurements = nextValues;
    return { ...report };
  },

  // ---- Products & Batch Inventory ----
  async listProducts(clubId: string): Promise<ProductItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('club_id', clubId)
        .order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => {
        const lowerName = String(p.name ?? '').toLowerCase();
        const fallbackImg = lowerName.includes('afresh')
          ? '/images/product-afresh.jpg'
          : lowerName.includes('protein')
            ? '/images/product-protein.jpg'
            : '/images/product-formula1.jpg';
        return {
          id: p.id as string,
          clubId: p.club_id as string,
          sku: p.sku as string,
          category: p.category as string,
          name: p.name as string,
          description: p.description as string,
          imageUrl: fallbackImg,
          mrpPaise: Number(p.mrp_paise),
          ingredientsText: p.ingredients_text as string,
          nutritionPerServing: (p.nutrition_json as Record<string, string>) ?? {},
          usageInstructions: p.usage_instructions as string,
          allergensText: p.allergens_text as string,
          isVerified: Boolean(p.is_verified),
          isAvailable: Boolean(p.is_available),
        };
      });
    }
    return getP1Store().products.filter((p) => p.clubId === clubId);
  },

  async createProduct(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: {
      sku: string;
      category: string;
      name: string;
      description: string;
      mrpRupees: number;
      ingredientsText: string;
      usageInstructions: string;
      allergensText: string;
    },
  ): Promise<ProductItem> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .insert({
          club_id: clubId,
          sku: input.sku.trim(),
          category: input.category.trim(),
          name: input.name.trim(),
          description: input.description.trim(),
          mrp_paise: rupeesToPaise(input.mrpRupees),
          ingredients_text: input.ingredientsText.trim(),
          nutrition_json: { serving: 'Refer to physical pack label' },
          usage_instructions: input.usageInstructions.trim(),
          allergens_text: input.allergensText.trim(),
          is_verified: true,
          is_available: true,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create product');
      return {
        id: data.id as string,
        clubId,
        sku: data.sku as string,
        category: data.category as string,
        name: data.name as string,
        description: data.description as string,
        imageUrl: '/images/product-formula1.jpg',
        mrpPaise: Number(data.mrp_paise),
        ingredientsText: data.ingredients_text as string,
        nutritionPerServing: (data.nutrition_json as Record<string, string>) ?? {},
        usageInstructions: data.usage_instructions as string,
        allergensText: data.allergens_text as string,
        isVerified: Boolean(data.is_verified),
        isAvailable: Boolean(data.is_available),
      };
    }
    const product: ProductItem = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      sku: input.sku.trim(),
      category: input.category.trim(),
      name: input.name.trim(),
      description: input.description.trim(),
      imageUrl: '/images/product-formula1.jpg',
      mrpPaise: rupeesToPaise(input.mrpRupees),
      ingredientsText: input.ingredientsText.trim(),
      nutritionPerServing: { serving: 'Refer to physical pack label' },
      usageInstructions: input.usageInstructions.trim(),
      allergensText: input.allergensText.trim(),
      isVerified: true,
      isAvailable: true,
    };
    getP1Store().products.unshift(product);
    return product;
  },

  async toggleProductAvailability(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    productId: string,
  ): Promise<ProductItem> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Product not found');
      const { data, error } = await supabase
        .from('products')
        .update({ is_available: !curr.is_available })
        .eq('id', productId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update product');
      return {
        id: data.id as string,
        clubId,
        sku: data.sku as string,
        category: data.category as string,
        name: data.name as string,
        description: data.description as string,
        imageUrl: '/images/product-formula1.jpg',
        mrpPaise: Number(data.mrp_paise),
        ingredientsText: data.ingredients_text as string,
        nutritionPerServing: (data.nutrition_json as Record<string, string>) ?? {},
        usageInstructions: data.usage_instructions as string,
        allergensText: data.allergens_text as string,
        isVerified: Boolean(data.is_verified),
        isAvailable: Boolean(data.is_available),
      };
    }
    const product = getP1Store().products.find((p) => p.id === productId && p.clubId === clubId);
    if (!product) throw new Error('Product not found');
    product.isAvailable = !product.isAvailable;
    return { ...product };
  },

  async createBatch(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: {
      productId: string;
      batchCode: string;
      expiryDate: string;
      quantityOnHand: number;
      lowStockThreshold: number;
      unitCostRupees: number;
    },
  ): Promise<ProductBatch> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('product_batches')
        .insert({
          club_id: clubId,
          product_id: input.productId,
          batch_code: input.batchCode.trim(),
          expiry_date: input.expiryDate,
          quantity_on_hand: Math.max(0, Math.trunc(input.quantityOnHand)),
          low_stock_threshold: Math.max(0, Math.trunc(input.lowStockThreshold)),
          unit_cost_paise: rupeesToPaise(input.unitCostRupees),
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create batch');
      return {
        id: data.id as string,
        clubId,
        productId: data.product_id as string,
        batchCode: data.batch_code as string,
        expiryDate: data.expiry_date as string,
        quantityOnHand: Number(data.quantity_on_hand),
        lowStockThreshold: Number(data.low_stock_threshold),
        unitCostPaise: Number(data.unit_cost_paise),
      };
    }
    const batch: ProductBatch = {
      id: `batch-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      productId: input.productId,
      batchCode: input.batchCode.trim(),
      expiryDate: input.expiryDate,
      quantityOnHand: Math.max(0, Math.trunc(input.quantityOnHand)),
      lowStockThreshold: Math.max(0, Math.trunc(input.lowStockThreshold)),
      unitCostPaise: rupeesToPaise(input.unitCostRupees),
    };
    getP1Store().batches.unshift(batch);
    return batch;
  },

  async listInventoryBatches(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ProductBatch[]> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('product_batches')
        .select('*')
        .eq('club_id', clubId)
        .order('expiry_date', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((b) => ({
        id: b.id as string,
        clubId: b.club_id as string,
        productId: b.product_id as string,
        batchCode: b.batch_code as string,
        expiryDate: b.expiry_date as string,
        quantityOnHand: Number(b.quantity_on_hand),
        lowStockThreshold: Number(b.low_stock_threshold),
        unitCostPaise: Number(b.unit_cost_paise),
      }));
    }
    return getP1Store().batches.filter((b) => b.clubId === clubId);
  },

  async adjustBatchStock(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    batchId: string,
    delta: number,
    reason: string,
  ): Promise<ProductBatch> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('product_batches')
        .select('*')
        .eq('id', batchId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Batch not found');
      const nextQty = Number(curr.quantity_on_hand) + delta;
      if (nextQty < 0) throw new Error('Stock quantity cannot become negative.');
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('product_batches')
        .update({ quantity_on_hand: nextQty })
        .eq('id', batchId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to adjust batch');
      if (userData.user) {
        await supabase.from('inventory_transactions').insert({
          club_id: clubId,
          product_id: curr.product_id as string,
          batch_id: batchId,
          tx_type: delta >= 0 ? 'addition' : 'deduction',
          quantity_delta: delta,
          reason,
          actor_user_id: userData.user.id,
        });
      }
      return {
        id: data.id as string,
        clubId,
        productId: data.product_id as string,
        batchCode: data.batch_code as string,
        expiryDate: data.expiry_date as string,
        quantityOnHand: Number(data.quantity_on_hand),
        lowStockThreshold: Number(data.low_stock_threshold),
        unitCostPaise: Number(data.unit_cost_paise),
      };
    }

    const store = getP1Store();
    const batch = store.batches.find((b) => b.id === batchId && b.clubId === clubId);
    if (!batch) throw new Error('Batch not found');
    const nextQty = batch.quantityOnHand + delta;
    if (nextQty < 0) throw new Error('Stock quantity cannot become negative.');

    batch.quantityOnHand = nextQty;
    store.inventoryTx.unshift({
      id: `itx-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      productId: batch.productId,
      batchId: batch.id,
      txType: delta >= 0 ? 'addition' : 'deduction',
      quantityDelta: delta,
      reason,
      createdAt: new Date().toISOString(),
    });
    return { ...batch };
  },

  // ---- Confidential Business, Sales, Refunds, Expenses & Commissions ----
  async listSales(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
  ): Promise<SaleRecord[]> {
    if (role === 'super_admin') throw new Error('Access denied: Super Admin cannot read private club sales.');
    const supabase = getSupabaseClient();
    if (supabase) {
      if (role === 'club_admin') {
        const { data, error } = await supabase
          .from('sales')
          .select('*, sale_items(item_label, quantity, unit_price_paise), payments(method, upi_reference, verification_status, receipts(receipt_number), refunds(amount_paise))')
          .eq('club_id', clubId)
          .order('created_at', { ascending: false });
        if (error) throw new Error(error.message);
        return (data ?? []).map((s) => {
          const item = ((s.sale_items as Array<Record<string, unknown>> | null) ?? [])[0];
          const pay = ((s.payments as Array<Record<string, unknown>> | null) ?? [])[0];
          const rec = ((pay?.receipts as Array<Record<string, unknown>> | null) ?? [])[0];
          const refs = (pay?.refunds as Array<Record<string, unknown>> | null) ?? [];
          const refundedPaise = refs.reduce((acc, r) => acc + Number(r.amount_paise ?? 0), 0);
          return {
            id: s.id as string,
            clubId: s.club_id as string,
            customerId: (s.customer_id as string) ?? null,
            customerName: s.customer_id ? 'Club Member' : 'Walk-in',
            saleType: s.sale_type as SaleRecord['saleType'],
            itemLabel: (item?.item_label as string) ?? 'Club Transaction',
            quantity: Number(item?.quantity ?? 1),
            unitPricePaise: Number(item?.unit_price_paise ?? s.total_paise),
            discountPaise: Number(s.discount_paise ?? 0),
            totalPaise: Number(s.total_paise),
            costPaise: Number(s.cost_paise ?? 0),
            paymentMethod: (pay?.method as SaleRecord['paymentMethod']) ?? 'upi_manual',
            upiReference: (pay?.upi_reference as string) ?? '',
            verificationStatus: (pay?.verification_status as SaleRecord['verificationStatus']) ?? 'pending',
            receiptNumber: (rec?.receipt_number as string) ?? 'SVH-PENDING',
            status: s.status as SaleRecord['status'],
            refundedPaise,
            createdAt: s.created_at as string,
          };
        });
      }
      if (role === 'customer') {
        const { data, error } = await supabase
          .from('payments')
          .select('*, receipts(receipt_number)')
          .eq('club_id', clubId)
          .order('paid_at', { ascending: false });
        if (error) throw new Error(error.message);
        return (data ?? []).map((p) => {
          const rec = ((p.receipts as Array<Record<string, unknown>> | null) ?? [])[0];
          return {
            id: (p.sale_id as string) ?? (p.id as string),
            clubId: p.club_id as string,
            customerId: (p.customer_id as string) ?? null,
            customerName: 'My Account',
            saleType: 'membership',
            itemLabel: 'Club Payment',
            quantity: 1,
            unitPricePaise: Number(p.amount_paise),
            discountPaise: 0,
            totalPaise: Number(p.amount_paise),
            costPaise: 0,
            paymentMethod: p.method as SaleRecord['paymentMethod'],
            upiReference: (p.upi_reference as string) ?? '',
            verificationStatus: p.verification_status as SaleRecord['verificationStatus'],
            receiptNumber: (rec?.receipt_number as string) ?? 'SVH-REC',
            status: 'completed',
            refundedPaise: 0,
            createdAt: p.paid_at as string,
          };
        });
      }
      return [];
    }

    const store = getP1Store();
    if (role === 'club_admin') {
      return store.sales.filter((s) => s.clubId === clubId);
    }
    if (role === 'customer') {
      const cust = store.customers.find((c) => c.clubId === clubId && c.userId === actorUserId);
      if (!cust) return [];
      return store.sales.filter((s) => s.clubId === clubId && s.customerId === cust.id);
    }
    return [];
  },

  async recordSale(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: SaleCreateInput,
  ): Promise<SaleRecord> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const unitPricePaise = rupeesToPaise(input.unitPriceRupees);
      const discountPaise = rupeesToPaise(input.discountRupees);
      const totalPaise = calculateSaleTotalPaise(input.quantity, unitPricePaise, discountPaise);
      const { data, error } = await supabase.rpc('record_sale_and_payment', {
        p_club_id: clubId,
        p_customer_id: input.customerId || null,
        p_sale_type: input.saleType,
        p_item_label: input.itemLabel,
        p_quantity: input.quantity,
        p_unit_price_paise: unitPricePaise,
        p_discount_paise: discountPaise,
        p_payment_method: input.paymentMethod,
        p_upi_reference: input.upiReference ?? '',
      });
      if (error) throw new Error(error.message);
      return {
        id: data as string,
        clubId,
        customerId: input.customerId ?? null,
        customerName: 'Club Member',
        saleType: input.saleType,
        itemLabel: input.itemLabel,
        quantity: input.quantity,
        unitPricePaise,
        discountPaise,
        totalPaise,
        costPaise: 0,
        paymentMethod: input.paymentMethod,
        upiReference: input.upiReference ?? '',
        verificationStatus: input.paymentMethod === 'cash' ? 'verified' : 'pending',
        receiptNumber: `SVH-${new Date().getFullYear()}-${String(data).slice(0, 6)}`,
        status: 'completed',
        refundedPaise: 0,
        createdAt: new Date().toISOString(),
      };
    }

    const store = getP1Store();
    const unitPricePaise = rupeesToPaise(input.unitPriceRupees);
    const discountPaise = rupeesToPaise(input.discountRupees);
    const totalPaise = calculateSaleTotalPaise(input.quantity, unitPricePaise, discountPaise);

    const customer = input.customerId
      ? store.customers.find((c) => c.id === input.customerId && c.clubId === clubId)
      : null;

    const sale: SaleRecord = {
      id: `sale-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      customerId: customer?.id ?? null,
      customerName: customer?.fullName ?? 'Walk-in / Club Member',
      saleType: input.saleType,
      itemLabel: input.itemLabel,
      quantity: input.quantity,
      unitPricePaise,
      discountPaise,
      totalPaise,
      costPaise: Math.trunc(totalPaise * 0.35),
      paymentMethod: input.paymentMethod,
      upiReference: input.upiReference ?? '',
      verificationStatus: input.paymentMethod === 'cash' ? 'verified' : 'pending',
      receiptNumber: `SVH-${new Date().getFullYear()}-${String(store.sales.length + 1).padStart(4, '0')}`,
      status: 'completed',
      refundedPaise: 0,
      createdAt: new Date().toISOString(),
    };
    store.sales.unshift(sale);

    if (customer?.assignedCoachId && sale.verificationStatus === 'verified') {
      const rule = store.commissionRules.find(
        (r) =>
          r.clubId === clubId &&
          r.isActive &&
          r.appliesTo === (input.saleType === 'membership' ? 'membership_sale' : 'product_sale'),
      );
      const coach = store.coaches.find((co) => co.id === customer.assignedCoachId && co.clubId === clubId);
      if (rule && coach) {
        const commissionPaise = calculateCommissionPaise(totalPaise, rule.rateBps);
        if (commissionPaise > 0) {
          store.commissions.unshift({
            id: `com-${crypto.randomUUID().slice(0, 8)}`,
            clubId,
            coachId: coach.id,
            coachName: coach.fullName,
            saleId: sale.id,
            amountPaise: commissionPaise,
            status: 'accrued',
            createdAt: sale.createdAt,
          });
        }
      }
    }

    return sale;
  },

  async verifyUpiSale(clubId: string, role: Exclude<AppRole, 'public'>, saleId: string, approve: boolean): Promise<SaleRecord> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('verify_club_upi_sale', {
        p_club_id: clubId,
        p_sale_id: saleId,
        p_approved: approve,
      });
      if (error) throw new Error(error.message);
      const sales = await this.listSales(clubId, '', 'club_admin');
      const matched = sales.find((s) => s.id === saleId);
      if (matched) return matched;
      throw new Error('Sale updated but could not reload.');
    }
    const store = getP1Store();
    const sale = store.sales.find((s) => s.id === saleId && s.clubId === clubId);
    if (!sale) throw new Error('Sale not found');
    sale.verificationStatus = approve ? 'verified' : 'rejected';
    return { ...sale };
  },

  async processRefund(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    saleId: string,
    refundRupees: number,
  ): Promise<SaleRecord> {
    assertClubAdmin(role);
    const refundPaise = rupeesToPaise(refundRupees);
    if (refundPaise <= 0) {
      throw new Error('Refund amount must be greater than zero.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('process_refund_reversal', {
        p_club_id: clubId,
        p_sale_id: saleId,
        p_amount_paise: refundPaise,
        p_reason: 'Admin refund reversal',
      });
      if (error) throw new Error(error.message);
      const sales = await this.listSales(clubId, '', 'club_admin');
      const matched = sales.find((s) => s.id === saleId);
      if (matched) return matched;
      throw new Error('Refund saved but could not reload sale.');
    }
    const store = getP1Store();
    const sale = store.sales.find((s) => s.id === saleId && s.clubId === clubId);
    if (!sale) throw new Error('Sale not found');

    if (sale.refundedPaise + refundPaise > sale.totalPaise) {
      throw new Error('Invalid refund amount: exceeds remaining refundable total.');
    }

    sale.refundedPaise += refundPaise;
    sale.status = sale.refundedPaise >= sale.totalPaise ? 'refunded' : 'partial_refund';

    for (const comm of store.commissions) {
      if (comm.clubId === clubId && comm.saleId === sale.id && comm.status === 'accrued') {
        comm.status = 'reversed';
      }
    }

    return { ...sale };
  },

  async listExpenses(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ExpenseRecord[]> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('club_id', clubId)
        .order('incurred_on', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((e) => ({
        id: e.id as string,
        clubId: e.club_id as string,
        category: e.category as string,
        description: e.description as string,
        amountPaise: Number(e.amount_paise),
        incurredOn: e.incurred_on as string,
      }));
    }
    return getP1Store().expenses.filter((e) => e.clubId === clubId);
  },

  async addExpense(clubId: string, role: Exclude<AppRole, 'public'>, input: ExpenseCreateInput): Promise<ExpenseRecord> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Authentication required');
      const { data, error } = await supabase
        .from('expenses')
        .insert({
          club_id: clubId,
          category: input.category,
          description: input.description,
          amount_paise: rupeesToPaise(input.amountRupees),
          incurred_on: input.incurredOn,
          recorded_by: userData.user.id,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to record expense');
      return {
        id: data.id as string,
        clubId,
        category: data.category as string,
        description: data.description as string,
        amountPaise: Number(data.amount_paise),
        incurredOn: data.incurred_on as string,
      };
    }
    const exp: ExpenseRecord = {
      id: `exp-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      category: input.category,
      description: input.description,
      amountPaise: rupeesToPaise(input.amountRupees),
      incurredOn: input.incurredOn,
    };
    getP1Store().expenses.unshift(exp);
    return exp;
  },

  async listCommissionRules(clubId: string, role: Exclude<AppRole, 'public'>): Promise<CommissionRule[]> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('commission_rules').select('*').eq('club_id', clubId);
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: r.id as string,
        clubId: r.club_id as string,
        name: r.name as string,
        appliesTo: r.applies_to as CommissionRule['appliesTo'],
        rateBps: Number(r.rate_bps),
        isActive: Boolean(r.is_active),
      }));
    }
    return getP1Store().commissionRules.filter((r) => r.clubId === clubId);
  },

  async listCommissionsAndPayouts(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
  ): Promise<{ commissions: CommissionRecord[]; payouts: PayoutRecord[] }> {
    if (role !== 'club_admin' && role !== 'coach') {
      throw new Error('Access denied: Commission records restricted.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const [commRes, payRes] = await Promise.all([
        supabase.from('commissions').select('*, coaches(profiles(full_name))').eq('club_id', clubId).order('created_at', { ascending: false }),
        supabase.from('payouts').select('*, coaches(profiles(full_name))').eq('club_id', clubId).order('paid_at', { ascending: false }),
      ]);
      return {
        commissions: (commRes.data ?? []).map((c) => {
          const co = c.coaches as unknown as { profiles?: { full_name?: string } } | null;
          return {
            id: c.id as string,
            clubId: c.club_id as string,
            coachId: c.coach_id as string,
            coachName: co?.profiles?.full_name ?? 'Coach',
            saleId: c.sale_id as string,
            amountPaise: Number(c.amount_paise),
            status: c.status as CommissionRecord['status'],
            createdAt: c.created_at as string,
          };
        }),
        payouts: (payRes.data ?? []).map((p) => {
          const co = p.coaches as unknown as { profiles?: { full_name?: string } } | null;
          return {
            id: p.id as string,
            clubId: p.club_id as string,
            coachId: p.coach_id as string,
            coachName: co?.profiles?.full_name ?? 'Coach',
            amountPaise: Number(p.amount_paise),
            method: p.method as PayoutRecord['method'],
            referenceNo: p.reference_no as string,
            paidAt: p.paid_at as string,
          };
        }),
      };
    }
    const store = getP1Store();
    if (role === 'club_admin') {
      return {
        commissions: store.commissions.filter((c) => c.clubId === clubId),
        payouts: store.payouts.filter((p) => p.clubId === clubId),
      };
    }
    const coach = store.coaches.find((co) => co.clubId === clubId && co.userId === actorUserId);
    if (!coach) return { commissions: [], payouts: [] };
    return {
      commissions: store.commissions.filter((c) => c.clubId === clubId && c.coachId === coach.id),
      payouts: store.payouts.filter((p) => p.clubId === clubId && p.coachId === coach.id),
    };
  },

  async recordCoachPayout(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    coachId: string,
    amountPaise: number,
    method: 'cash' | 'upi_manual' | 'bank_transfer',
    referenceNo: string,
  ): Promise<PayoutRecord> {
    assertClubAdmin(role);
    if (amountPaise <= 0) throw new Error('Payout amount must be greater than zero.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Authentication required');
      const { data, error } = await supabase
        .from('payouts')
        .insert({
          club_id: clubId,
          coach_id: coachId,
          amount_paise: Math.trunc(amountPaise),
          method,
          reference_no: referenceNo,
          paid_by: userData.user.id,
        })
        .select('*, coaches(profiles(full_name))')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to record payout');
      await supabase
        .from('commissions')
        .update({ status: 'paid' })
        .eq('club_id', clubId)
        .eq('coach_id', coachId)
        .eq('status', 'accrued');
      const co = data.coaches as unknown as { profiles?: { full_name?: string } } | null;
      return {
        id: data.id as string,
        clubId,
        coachId,
        coachName: co?.profiles?.full_name ?? 'Coach',
        amountPaise: Number(data.amount_paise),
        method,
        referenceNo,
        paidAt: data.paid_at as string,
      };
    }

    const store = getP1Store();
    const coach = store.coaches.find((c) => c.id === coachId && c.clubId === clubId);
    if (!coach) throw new Error('Coach not found');
    const payout: PayoutRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      coachId,
      coachName: coach.fullName,
      amountPaise: Math.trunc(amountPaise),
      method,
      referenceNo,
      paidAt: new Date().toISOString(),
    };
    store.payouts.unshift(payout);
    for (const c of store.commissions) {
      if (c.clubId === clubId && c.coachId === coachId && c.status === 'accrued') {
        c.status = 'paid';
      }
    }
    return payout;
  },
};
