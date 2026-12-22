import { getSupabaseClient } from '@/lib/supabase';
import { getSyntheticDb } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { rupeesToPaise } from '@/services/p1/p1Math';
import { getP5Store } from '@/services/p5/p5SyntheticData';
import type { AppRole } from '@/types/domain';
import type {
  ClubFlavour,
  DailyActionCentreStats,
  MembershipPaymentRecord,
  OfflineAttendanceQueueItem,
  ServingOrder,
  ServingOrderStatus,
  ServingTransactionEntry,
  WalletMembershipSummary,
} from '@/types/p5';
import type { CreateServingOrderInput, PartialPaymentInput } from '@/schemas/p5';

function assertClubAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin') {
    throw new Error('Access denied: Club Admin role required.');
  }
}

export function todayIstDate(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

export const p5Service = {
  // ---- Flavours (DB-configurable) ----
  async listFlavours(clubId: string): Promise<ClubFlavour[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('club_flavours')
        .select('*')
        .eq('club_id', clubId)
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((f) => ({
        id: f.id as string,
        clubId: f.club_id as string,
        beverageType: f.beverage_type as ClubFlavour['beverageType'],
        flavourName: f.flavour_name as string,
        isActive: Boolean(f.is_active),
        sortOrder: Number(f.sort_order ?? 0),
      }));
    }
    return getP5Store().flavours.filter((f) => f.clubId === clubId && f.isActive);
  },

  async addFlavour(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    beverageType: 'f1' | 'afresh',
    flavourName: string,
  ): Promise<ClubFlavour> {
    assertClubAdmin(role);
    const cleaned = flavourName.trim();
    if (cleaned.length < 2) throw new Error('Flavour name must be at least 2 characters.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('club_flavours')
        .insert({ club_id: clubId, beverage_type: beverageType, flavour_name: cleaned })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to add flavour');
      return {
        id: data.id as string,
        clubId,
        beverageType,
        flavourName: cleaned,
        isActive: true,
        sortOrder: Number(data.sort_order ?? 0),
      };
    }
    const item: ClubFlavour = {
      id: `flav-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      beverageType,
      flavourName: cleaned,
      isActive: true,
      sortOrder: getP5Store().flavours.length + 1,
    };
    getP5Store().flavours.push(item);
    return item;
  },

  // ---- Digital Membership Wallet ----
  async listWallets(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<WalletMembershipSummary[]> {
    if (role === 'super_admin') throw new Error('Access denied: Super Admin cannot view member wallets.');
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('memberships')
        .select('*, membership_plans(name), customers(user_id, profiles(full_name))')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });
      if (customerIdFilter) query = query.eq('customer_id', customerIdFilter);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((m) => {
        const plan = m.membership_plans as unknown as { name?: string } | null;
        const cust = m.customers as unknown as { profiles?: { full_name?: string } } | null;
        return {
          membershipId: m.id as string,
          clubId: m.club_id as string,
          customerId: m.customer_id as string,
          customerName: cust?.profiles?.full_name ?? 'Member',
          planName: plan?.name ?? 'Club Membership',
          membershipCode: (m.membership_code as string) ?? `MEM-${String(m.id).slice(0, 8).toUpperCase()}`,
          membershipQrCode: (m.membership_qr_code as string) ?? `svh360://wallet/${clubId}/${m.id}`,
          status: m.status as WalletMembershipSummary['status'],
          startsOn: m.starts_on as string,
          endsOn: m.ends_on as string,
          f1Total: Number(m.f1_total),
          f1Remaining: Number(m.f1_remaining),
          afreshTotal: Number(m.afresh_total),
          afreshRemaining: Number(m.afresh_remaining),
          frozenAt: (m.frozen_at as string) ?? null,
          freezeReason: (m.freeze_reason as string) ?? null,
          totalFrozenDays: Number(m.total_frozen_days ?? 0),
          carryForwardEnabled: Boolean(m.carry_forward_enabled),
          amountDuePaise: Number(m.amount_due_paise ?? 0),
          paidPaise: Number(m.paid_paise ?? 0),
        };
      });
    }

    const store = getP5Store();
    const p1Customers = getP1Store().customers.filter((c) => c.clubId === clubId);
    let allowedCustomerIds = new Set(p1Customers.map((c) => c.id));
    if (role === 'customer') {
      allowedCustomerIds = new Set(p1Customers.filter((c) => c.userId === actorUserId).map((c) => c.id));
    }
    return store.wallets
      .filter(
        (w) =>
          w.clubId === clubId &&
          allowedCustomerIds.has(w.customerId) &&
          (!customerIdFilter || w.customerId === customerIdFilter),
      )
      .map((w) => ({ ...w }));
  },

  async freezeMembership(clubId: string, role: Exclude<AppRole, 'public'>, membershipId: string, reason: string): Promise<WalletMembershipSummary> {
    assertClubAdmin(role);
    if (reason.trim().length < 3) throw new Error('Freeze reason is required.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('freeze_membership', {
        p_club_id: clubId,
        p_membership_id: membershipId,
        p_reason: reason.trim(),
      });
      if (error) throw new Error(error.message);
      const list = await this.listWallets(clubId, '', 'club_admin');
      const updated = list.find((w) => w.membershipId === membershipId);
      if (updated) return updated;
      throw new Error('Membership frozen but could not reload.');
    }
    const w = getP5Store().wallets.find((x) => x.clubId === clubId && x.membershipId === membershipId);
    if (!w) throw new Error('Membership not found');
    if (w.status !== 'active') throw new Error('Only active memberships can be frozen.');
    if (w.frozenAt) throw new Error('Membership is already frozen.');
    w.frozenAt = new Date().toISOString();
    w.freezeReason = reason.trim();
    return { ...w };
  },

  async resumeMembership(clubId: string, role: Exclude<AppRole, 'public'>, membershipId: string, simulatedDays = 1): Promise<{ wallet: WalletMembershipSummary; daysExtended: number }> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: days, error } = await supabase.rpc('resume_membership', {
        p_club_id: clubId,
        p_membership_id: membershipId,
      });
      if (error) throw new Error(error.message);
      const list = await this.listWallets(clubId, '', 'club_admin');
      const updated = list.find((w) => w.membershipId === membershipId);
      if (updated) return { wallet: updated, daysExtended: Number(days ?? 0) };
      throw new Error('Membership resumed but could not reload.');
    }
    const w = getP5Store().wallets.find((x) => x.clubId === clubId && x.membershipId === membershipId);
    if (!w) throw new Error('Membership not found');
    if (!w.frozenAt) throw new Error('Membership is not currently frozen.');
    const daysExtended = Math.max(0, simulatedDays);
    w.frozenAt = null;
    w.freezeReason = null;
    w.totalFrozenDays += daysExtended;
    const end = new Date(w.endsOn);
    end.setDate(end.getDate() + daysExtended);
    w.endsOn = end.toISOString().slice(0, 10);
    return { wallet: { ...w }, daysExtended };
  },

  async toggleCarryForward(clubId: string, role: Exclude<AppRole, 'public'>, membershipId: string): Promise<WalletMembershipSummary> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr } = await supabase.from('memberships').select('carry_forward_enabled').eq('id', membershipId).eq('club_id', clubId).single();
      if (!curr) throw new Error('Membership not found');
      const { error } = await supabase
        .from('memberships')
        .update({ carry_forward_enabled: !curr.carry_forward_enabled })
        .eq('id', membershipId)
        .eq('club_id', clubId);
      if (error) throw new Error(error.message);
      const list = await this.listWallets(clubId, '', 'club_admin');
      const updated = list.find((w) => w.membershipId === membershipId);
      if (updated) return updated;
      throw new Error('Carry-forward updated but could not reload.');
    }
    const w = getP5Store().wallets.find((x) => x.clubId === clubId && x.membershipId === membershipId);
    if (!w) throw new Error('Membership not found');
    w.carryForwardEnabled = !w.carryForwardEnabled;
    return { ...w };
  },

  async recordPartialPayment(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    membershipId: string,
    input: PartialPaymentInput,
  ): Promise<MembershipPaymentRecord> {
    assertClubAdmin(role);
    const amountPaise = rupeesToPaise(input.amountRupees);
    if (amountPaise <= 0) throw new Error('Amount must be greater than zero.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('record_membership_partial_payment', {
        p_club_id: clubId,
        p_membership_id: membershipId,
        p_amount_paise: amountPaise,
        p_method: input.method,
        p_reference_no: input.referenceNo ?? '',
      });
      if (error) throw new Error(error.message);
      return {
        id: data as string,
        clubId,
        membershipId,
        customerId: '',
        amountPaise,
        method: input.method,
        referenceNo: input.referenceNo ?? '',
        verificationStatus: 'verified',
        paidAt: new Date().toISOString(),
      };
    }

    const store = getP5Store();
    const w = store.wallets.find((x) => x.clubId === clubId && x.membershipId === membershipId);
    if (!w) throw new Error('Membership not found');
    w.paidPaise += amountPaise;
    w.amountDuePaise = Math.max(0, w.amountDuePaise - amountPaise);
    const mem = getP1Store().memberships.find((m) => m.id === membershipId && m.clubId === clubId);
    if (mem && w.amountDuePaise === 0) mem.paymentStatus = 'paid';

    const pay: MembershipPaymentRecord = {
      id: `mpay-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      membershipId,
      customerId: w.customerId,
      amountPaise,
      method: input.method,
      referenceNo: input.referenceNo ?? '',
      verificationStatus: 'verified',
      paidAt: new Date().toISOString(),
    };
    store.membershipPayments.unshift(pay);
    return pay;
  },

  async listMembershipPayments(clubId: string, membershipId?: string): Promise<MembershipPaymentRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('membership_payments').select('*').eq('club_id', clubId).order('paid_at', { ascending: false });
      if (membershipId) query = query.eq('membership_id', membershipId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        id: p.id as string,
        clubId: p.club_id as string,
        membershipId: p.membership_id as string,
        customerId: p.customer_id as string,
        amountPaise: Number(p.amount_paise),
        method: p.method as MembershipPaymentRecord['method'],
        referenceNo: (p.reference_no as string) ?? '',
        verificationStatus: p.verification_status as MembershipPaymentRecord['verificationStatus'],
        paidAt: p.paid_at as string,
      }));
    }
    return getP5Store().membershipPayments.filter(
      (p) => p.clubId === clubId && (!membershipId || p.membershipId === membershipId),
    );
  },

  async listServingTransactions(clubId: string, membershipId?: string): Promise<ServingTransactionEntry[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('serving_transactions').select('*').eq('club_id', clubId).order('created_at', { ascending: false }).limit(50);
      if (membershipId) query = query.eq('membership_id', membershipId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((tx) => ({
        id: tx.id as string,
        clubId: tx.club_id as string,
        membershipId: tx.membership_id as string,
        beverageType: tx.beverage_type as ServingTransactionEntry['beverageType'],
        delta: Number(tx.delta),
        balanceAfter: Number(tx.balance_after),
        reason: Number(tx.delta) < 0 ? 'Served deduction' : 'Reversal / adjustment',
        createdAt: tx.created_at as string,
      }));
    }
    return getP5Store().servingTransactions.filter(
      (t) => t.clubId === clubId && (!membershipId || t.membershipId === membershipId),
    );
  },

  // ---- Digital Token & Preparation Queue (Deferred Exactly-Once Deduction) ----
  async listServingOrders(clubId: string, serviceDate = todayIstDate()): Promise<ServingOrder[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('serving_orders')
        .select('*, customers(profiles(full_name))')
        .eq('club_id', clubId)
        .eq('service_date', serviceDate)
        .order('token_number', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((o) => {
        const cust = o.customers as unknown as { profiles?: { full_name?: string } } | null;
        return {
          id: o.id as string,
          clubId: o.club_id as string,
          attendanceId: (o.attendance_id as string) ?? null,
          customerId: (o.customer_id as string) ?? null,
          customerName: (o.guest_name as string) ?? cust?.profiles?.full_name ?? 'Member',
          membershipId: (o.membership_id as string) ?? null,
          guestName: (o.guest_name as string) ?? null,
          serviceDate: o.service_date as string,
          tokenNumber: Number(o.token_number),
          orderType: o.order_type as ServingOrder['orderType'],
          sessionSlot: o.session_slot as ServingOrder['sessionSlot'],
          status: o.status as ServingOrderStatus,
          f1Servings: Number(o.f1_servings),
          afreshServings: Number(o.afresh_servings),
          shakeFlavour: (o.shake_flavour as string) ?? '',
          afreshFlavour: (o.afresh_flavour as string) ?? '',
          specialInstructions: (o.special_instructions as string) ?? '',
          idempotencyKey: o.idempotency_key as string,
          balanceDeducted: Boolean(o.balance_deducted),
          inventoryDeducted: Boolean(o.inventory_deducted),
          servedAt: (o.served_at as string) ?? null,
          cancelledAt: (o.cancelled_at as string) ?? null,
          cancellationReason: (o.cancellation_reason as string) ?? null,
          createdAt: o.created_at as string,
        };
      });
    }
    return getP5Store()
      .orders.filter((o) => o.clubId === clubId && o.serviceDate === serviceDate)
      .sort((a, b) => a.tokenNumber - b.tokenNumber);
  },

  async createServingOrder(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    input: CreateServingOrderInput,
    idempotencyKey = `ord-${crypto.randomUUID().slice(0, 12)}`,
  ): Promise<ServingOrder> {
    if (role === 'super_admin') throw new Error('Super Admin cannot create club serving orders.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: orderId, error } = await supabase.rpc('create_smartserve_order', {
        p_club_id: clubId,
        p_customer_id: input.orderType === 'guest' ? null : (input.customerId || null),
        p_guest_name: input.guestName ?? null,
        p_order_type: input.orderType,
        p_session_slot: input.sessionSlot,
        p_f1_servings: input.f1Servings,
        p_afresh_servings: input.afreshServings,
        p_shake_flavour: input.shakeFlavour,
        p_afresh_flavour: input.afreshFlavour,
        p_special_instructions: input.specialInstructions ?? '',
        p_idempotency_key: idempotencyKey,
      });
      if (error) throw new Error(error.message);
      const list = await this.listServingOrders(clubId);
      const matched = list.find((o) => o.id === orderId);
      if (matched) return matched;
      throw new Error('Token created but could not reload order.');
    }

    const store = getP5Store();
    // Idempotent replay protection
    const existing = store.orders.find((o) => o.clubId === clubId && o.idempotencyKey === idempotencyKey);
    if (existing) return { ...existing };

    let wallet: WalletMembershipSummary | undefined;
    let customerName = input.guestName?.trim() || 'Guest Visitor';
    if (input.orderType !== 'guest') {
      if (!input.customerId) throw new Error('Select a member for non-guest orders.');
      wallet = store.wallets.find((w) => w.clubId === clubId && w.customerId === input.customerId && w.status === 'active');
      if (!wallet) throw new Error('No active membership wallet found for this member.');
      if (wallet.frozenAt) throw new Error('Membership is currently frozen. Resume before ordering.');
      if (wallet.f1Remaining < input.f1Servings || wallet.afreshRemaining < input.afreshServings) {
        throw new Error('Insufficient remaining Shake or Afresh servings.');
      }
      customerName = wallet.customerName;
    }

    // Sequential daily token per club (does NOT deduct balance yet!)
    const dateKey = todayIstDate();
    const counterKey = `${clubId}:${dateKey}`;
    const nextToken = (store.lastTokenByClubDate[counterKey] ?? 0) + 1;
    store.lastTokenByClubDate[counterKey] = nextToken;

    const order: ServingOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      attendanceId: null,
      customerId: input.orderType === 'guest' ? null : (input.customerId ?? null),
      customerName,
      membershipId: input.orderType === 'guest' ? null : (wallet?.membershipId ?? null),
      guestName: input.orderType === 'guest' ? customerName : null,
      serviceDate: dateKey,
      tokenNumber: nextToken,
      orderType: input.orderType,
      sessionSlot: input.sessionSlot,
      status: 'WAITING',
      f1Servings: input.f1Servings,
      afreshServings: input.afreshServings,
      shakeFlavour: input.shakeFlavour,
      afreshFlavour: input.afreshFlavour,
      specialInstructions: input.specialInstructions ?? '',
      idempotencyKey,
      balanceDeducted: false, // STRICT: never deducted prematurely!
      inventoryDeducted: false,
      servedAt: null,
      cancelledAt: null,
      cancellationReason: null,
      createdAt: new Date().toISOString(),
    };
    store.orders.push(order);

    getSyntheticDb().auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      actorUserId,
      actorName: role,
      action: 'smartserve.token_created',
      entityType: 'serving_orders',
      entityId: order.id,
      metadata: { tokenNumber: nextToken, orderType: input.orderType },
      createdAt: order.createdAt,
    });

    return { ...order };
  },

  async advanceOrderStatus(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    orderId: string,
    nextStatus: Exclude<ServingOrderStatus, 'WAITING'>,
    reason?: string,
  ): Promise<ServingOrder> {
    if (role !== 'club_admin' && role !== 'coach') {
      throw new Error('Only Club Admin or Coach can advance the preparation queue.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('advance_serving_order_status', {
        p_club_id: clubId,
        p_order_id: orderId,
        p_next_status: nextStatus,
        p_reason: reason ?? null,
      });
      if (error) throw new Error(error.message);
      const list = await this.listServingOrders(clubId);
      const matched = list.find((o) => o.id === orderId);
      if (matched) return matched;
      throw new Error('Order updated but could not reload.');
    }

    const store = getP5Store();
    const order = store.orders.find((o) => o.clubId === clubId && o.id === orderId);
    if (!order) throw new Error('Serving order not found.');
    if (order.status === nextStatus) return { ...order }; // Idempotent replay
    if (order.status === 'SERVED' || order.status === 'CANCELLED') {
      throw new Error(`Cannot change order from terminal status ${order.status}.`);
    }
    if (nextStatus === 'PREPARING' && order.status !== 'WAITING') {
      throw new Error('Only WAITING orders can move to PREPARING.');
    }

    if (nextStatus === 'SERVED') {
      // Exactly-once atomic deduction on SERVED confirmation!
      if (order.membershipId && !order.balanceDeducted) {
        const wallet = store.wallets.find((w) => w.clubId === clubId && w.membershipId === order.membershipId);
        if (!wallet) throw new Error('Linked membership wallet not found.');
        if (wallet.f1Remaining < order.f1Servings || wallet.afreshRemaining < order.afreshServings) {
          throw new Error(`Insufficient balance to serve token #${order.tokenNumber}.`);
        }
        wallet.f1Remaining -= order.f1Servings;
        wallet.afreshRemaining -= order.afreshServings;
        const p1Mem = getP1Store().memberships.find((m) => m.id === order.membershipId && m.clubId === clubId);
        if (p1Mem) {
          p1Mem.f1Remaining = wallet.f1Remaining;
          p1Mem.afreshRemaining = wallet.afreshRemaining;
        }
        const nowIso = new Date().toISOString();
        if (order.f1Servings > 0) {
          store.servingTransactions.unshift({
            id: `stx-${crypto.randomUUID().slice(0, 8)}`,
            clubId,
            membershipId: wallet.membershipId,
            beverageType: 'f1',
            delta: -order.f1Servings,
            balanceAfter: wallet.f1Remaining,
            reason: `Token #${order.tokenNumber} served (${order.shakeFlavour || 'F1'})`,
            createdAt: nowIso,
          });
        }
        if (order.afreshServings > 0) {
          store.servingTransactions.unshift({
            id: `stx-${crypto.randomUUID().slice(0, 8)}`,
            clubId,
            membershipId: wallet.membershipId,
            beverageType: 'afresh',
            delta: -order.afreshServings,
            balanceAfter: wallet.afreshRemaining,
            reason: `Token #${order.tokenNumber} served (${order.afreshFlavour || 'Afresh'})`,
            createdAt: nowIso,
          });
        }
        order.balanceDeducted = true;
      }
      order.status = 'SERVED';
      order.servedAt = new Date().toISOString();
    } else if (nextStatus === 'CANCELLED') {
      order.status = 'CANCELLED';
      order.cancelledAt = new Date().toISOString();
      order.cancellationReason = reason?.trim() || 'Cancelled before serving';
    } else {
      order.status = nextStatus;
    }

    return { ...order };
  },

  // ---- Offline Attendance Queue & Conflict Resolution ----
  queueOfflineCheckIn(item: Omit<OfflineAttendanceQueueItem, 'syncStatus' | 'clientRecordedAt'>): OfflineAttendanceQueueItem {
    const store = getP5Store();
    const existing = store.offlineQueue.find((q) => q.idempotencyKey === item.idempotencyKey);
    if (existing) return existing;

    // Detect same-session duplicate conflict locally
    const hasConflict = store.offlineQueue.some(
      (q) =>
        q.clubId === item.clubId &&
        q.customerId === item.customerId &&
        q.sessionSlot === item.sessionSlot &&
        q.syncStatus !== 'conflict',
    );
    const queued: OfflineAttendanceQueueItem = {
      ...item,
      clientRecordedAt: new Date().toISOString(),
      syncStatus: hasConflict ? 'conflict' : 'pending_sync',
      conflictReason: hasConflict ? 'Duplicate check-in queued for the same session slot.' : undefined,
    };
    store.offlineQueue.unshift(queued);
    return queued;
  },

  listOfflineQueue(clubId: string): OfflineAttendanceQueueItem[] {
    return getP5Store().offlineQueue.filter((q) => q.clubId === clubId);
  },

  async syncOfflineQueue(clubId: string, actorUserId: string, role: Exclude<AppRole, 'public'>): Promise<{ synced: number; conflicts: number }> {
    const queue = getP5Store().offlineQueue.filter((q) => q.clubId === clubId && q.syncStatus === 'pending_sync');
    let synced = 0;
    let conflicts = 0;
    for (const item of queue) {
      try {
        await this.createServingOrder(
          clubId,
          actorUserId,
          role,
          {
            customerId: item.customerId,
            orderType: item.attendanceType === 'guest' ? 'guest' : item.attendanceType === 'takeaway' ? 'takeaway' : 'dine_in',
            sessionSlot: item.sessionSlot,
            f1Servings: 1,
            afreshServings: 1,
            shakeFlavour: 'French Vanilla',
            afreshFlavour: 'Lemon',
            specialInstructions: 'Synced from offline kiosk queue',
          },
          item.idempotencyKey,
        );
        item.syncStatus = 'synced';
        synced += 1;
      } catch (err) {
        item.syncStatus = 'conflict';
        item.conflictReason = err instanceof Error ? err.message : 'Sync conflict';
        conflicts += 1;
      }
    }
    return { synced, conflicts };
  },

  resolveOfflineConflict(idempotencyKey: string, action: 'discard' | 'retry'): void {
    const store = getP5Store();
    if (action === 'discard') {
      store.offlineQueue = store.offlineQueue.filter((q) => q.idempotencyKey !== idempotencyKey);
      return;
    }
    const item = store.offlineQueue.find((q) => q.idempotencyKey === idempotencyKey);
    if (item) {
      item.syncStatus = 'pending_sync';
      item.conflictReason = undefined;
    }
  },

  // ---- Daily Admin Action Centre (16 Live KPI Cards) ----
  async getDailyActionCentre(clubId: string, role: Exclude<AppRole, 'public'>): Promise<DailyActionCentreStats> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('get_admin_action_centre', { p_club_id: clubId });
      if (error) throw new Error(error.message);
      return data as DailyActionCentreStats;
    }

    const today = todayIstDate();
    const p1 = getP1Store();
    const p5 = getP5Store();
    const clubMembers = p1.customers.filter((c) => c.clubId === clubId);
    const clubAtt = p1.attendance.filter((a) => a.clubId === clubId && a.status !== 'voided');
    const clubOrders = p5.orders.filter((o) => o.clubId === clubId && o.serviceDate === today);
    const clubBatches = p1.batches.filter((b) => b.clubId === clubId);
    const clubWallets = p5.wallets.filter((w) => w.clubId === clubId && w.status === 'active');

    const todaysAttCustIds = new Set(clubAtt.filter((a) => a.checkInDate === today).map((a) => a.customerId));
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);
    const fortyFiveDaysAhead = new Date(Date.now() + 45 * 86400_000).toISOString().slice(0, 10);
    const sevenDaysAhead = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

    return {
      todaysAttendance: todaysAttCustIds.size,
      pendingAttendance: clubWallets.filter((w) => !w.frozenAt && !todaysAttCustIds.has(w.customerId)).length,
      activeMemberships: clubWallets.length,
      trialCustomers: clubMembers.filter((c) => c.status === 'trial').length,
      trialsEndingToday: clubWallets.filter((w) => w.planName.toLowerCase().includes('trial') && w.endsOn === today).length,
      renewalsDue: clubWallets.filter((w) => w.endsOn >= today && w.endsOn <= sevenDaysAhead).length,
      bodyAnalysesDue: clubMembers.filter((c) => !c.nextCheckupDate || c.nextCheckupDate <= today).length,
      pendingPayments: p1.sales.filter((s) => s.clubId === clubId && s.verificationStatus === 'pending').length,
      pendingPrepOrders: clubOrders.filter((o) => o.status === 'WAITING' || o.status === 'PREPARING' || o.status === 'READY').length,
      lowStockProducts: clubBatches.filter((b) => b.quantityOnHand <= b.lowStockThreshold).length,
      expiringProducts: clubBatches.filter((b) => b.expiryDate >= today && b.expiryDate <= fortyFiveDaysAhead).length,
      inactiveCustomers: clubMembers.filter((c) => c.status === 'active' && !clubAtt.some((a) => a.customerId === c.id && a.checkInDate >= sevenDaysAgo)).length,
      followUpsDue: p1.coachFollowUps.filter((f) => f.clubId === clubId && !f.completed && f.dueDate <= today).length,
      todaysCollectionsPaise: p1.sales.filter((s) => s.clubId === clubId && s.verificationStatus === 'verified' && s.createdAt.slice(0, 10) === today).reduce((sum, s) => sum + s.totalPaise, 0),
      todaysExpensesPaise: p1.expenses.filter((e) => e.clubId === clubId && e.incurredOn === today).reduce((sum, e) => sum + e.amountPaise, 0),
      outstandingDuesPaise: clubWallets.reduce((sum, w) => sum + w.amountDuePaise, 0),
    };
  },
};
