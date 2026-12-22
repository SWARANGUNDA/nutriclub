import { getSupabaseClient } from '@/lib/supabase';
import { getSyntheticDb } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { rupeesToPaise } from '@/services/p1/p1Math';
import { assertClubAdmin } from '@/services/p1/p1Shared';
import { p1Customers } from '@/services/p1/p1Customers';
import type { AppRole } from '@/types/domain';
import type { AttendanceRecord, MembershipPlan, MembershipRecord } from '@/types/p1';
import type { MembershipPlanInput } from '@/schemas/p1';

export const p1Memberships = {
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
    const visibleCustomers = await p1Customers.listCustomers(clubId, actorUserId, role);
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
    const visibleCustomers = await p1Customers.listCustomers(clubId, actorUserId, role);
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
};
