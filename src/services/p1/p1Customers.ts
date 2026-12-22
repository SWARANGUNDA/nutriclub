import { getSupabaseClient } from '@/lib/supabase';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { assertClubAdmin } from '@/services/p1/p1Shared';
import { p4Service } from '@/services/p4/p4Service';
import type { AppRole } from '@/types/domain';
import type { CoachFollowUp, CoachRecord, CustomerRecord } from '@/types/p1';
import type { CustomerCreateInput } from '@/schemas/p1';

export const p1Customers = {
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
};
