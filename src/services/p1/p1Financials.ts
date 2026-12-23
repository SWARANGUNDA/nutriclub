import { getSupabaseClient } from '@/lib/supabase';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { calculateCommissionPaise, calculateSaleTotalPaise, rupeesToPaise } from '@/services/p1/p1Math';
import { assertClubAdmin } from '@/services/p1/p1Shared';
import type { AppRole } from '@/types/domain';
import type { CommissionRecord, CommissionRule, ExpenseRecord, PayoutRecord, SaleRecord } from '@/types/p1';
import type { ExpenseCreateInput, SaleCreateInput } from '@/schemas/p1';

export const p1Financials = {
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

    // V2.1 Rule: Automatic 5% membership commission accrual is permanently disabled for new transactions.
    // Historical commission rows remain preserved for audit; coach incentives use the V2.7 Milestone Reward Engine.
    if (input.saleType === 'product' && customer?.assignedCoachId && sale.verificationStatus === 'verified') {
      const rule = store.commissionRules.find(
        (r) => r.clubId === clubId && r.isActive && r.appliesTo === 'product_sale',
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
