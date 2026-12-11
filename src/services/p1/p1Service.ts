import { getSupabaseClient } from '@/lib/supabase';
import { getSyntheticDb } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import {
  calculateBmi,
  calculateCommissionPaise,
  calculateSaleTotalPaise,
  rupeesToPaise,
} from '@/services/p1/p1Math';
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
        .select('*, profiles(full_name, phone, preferred_language)')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => {
        const prof = row.profiles as unknown as { full_name?: string; phone?: string; preferred_language?: string } | null;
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
          dietaryPreference: 'Vegetarian',
          allergies: [],
          medicalFlags: [],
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

  // ---- Coaches & Follow-ups ----
  async listCoaches(clubId: string, role: Exclude<AppRole, 'public'>): Promise<CoachRecord[]> {
    if (role === 'super_admin' || role === 'customer') {
      throw new Error('Access denied: Coach directory unavailable for this role.');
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
    const store = getP1Store();
    const coach = store.coaches.find((c) => c.clubId === clubId && c.userId === actorUserId) ?? store.coaches.find((c) => c.clubId === clubId);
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
        .eq('is_active', true);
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

  async listMemberships(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<MembershipRecord[]> {
    if (role === 'super_admin') throw new Error('Access denied');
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

  // ---- Atomic Attendance & Serving Deduction ----
  async listAttendance(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<AttendanceRecord[]> {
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

    // Atomic update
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
        p_reason: reason,
      });
      if (error) throw new Error(error.message);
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
        costPaise: Math.trunc(totalPaise * 0.35),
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

    // Genuine-sale commission (only if assigned coach & active rule exists)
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('process_refund_reversal', {
        p_club_id: clubId,
        p_sale_id: saleId,
        p_amount_paise: rupeesToPaise(refundRupees),
        p_reason: 'Admin refund reversal',
      });
      if (error) throw new Error(error.message);
    }
    const store = getP1Store();
    const sale = store.sales.find((s) => s.id === saleId && s.clubId === clubId);
    if (!sale) throw new Error('Sale not found');

    const refundPaise = rupeesToPaise(refundRupees);
    if (refundPaise <= 0 || sale.refundedPaise + refundPaise > sale.totalPaise) {
      throw new Error('Invalid refund amount: exceeds remaining refundable total.');
    }

    sale.refundedPaise += refundPaise;
    sale.status = sale.refundedPaise >= sale.totalPaise ? 'refunded' : 'partial_refund';

    // Reverse accrued commissions linked to this sale when refunded
    for (const comm of store.commissions) {
      if (comm.clubId === clubId && comm.saleId === sale.id && comm.status === 'accrued') {
        comm.status = 'reversed';
      }
    }

    return { ...sale };
  },

  async listExpenses(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ExpenseRecord[]> {
    assertClubAdmin(role);
    return getP1Store().expenses.filter((e) => e.clubId === clubId);
  },

  async addExpense(clubId: string, role: Exclude<AppRole, 'public'>, input: ExpenseCreateInput): Promise<ExpenseRecord> {
    assertClubAdmin(role);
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
    const store = getP1Store();
    const coach = store.coaches.find((c) => c.id === coachId && c.clubId === clubId);
    if (!coach) throw new Error('Coach not found');
    const payout: PayoutRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      coachId,
      coachName: coach.fullName,
      amountPaise,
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
