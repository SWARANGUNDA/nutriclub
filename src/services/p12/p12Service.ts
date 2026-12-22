import { assertDemoAllowed, getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import type { AppLanguage } from '@/types/domain';

export interface ClubThemeConfig {
  clubId: string;
  brandDisplayName: string;
  primaryHex: string;
  secondaryHex: string;
  customUpiId: string;
  reportFooterNote: string;
}

export interface ClubBranch {
  id: string;
  clubId: string;
  branchName: string;
  city: string;
  address: string;
  activeMembersCount: number;
  inventoryUnitsCount: number;
  isPrimary: boolean;
}

export interface SaasInvoice {
  id: string;
  clubId: string;
  invoiceNumber: string;
  planName: string;
  subtotalPaise: number;
  gstRateBps: number;
  gstPaise: number;
  totalPaise: number;
  status: 'issued' | 'paid' | 'overdue' | 'void';
  issuedOn: string;
  dueOn: string;
}

export interface FeatureFlagEntry {
  flagKey: string;
  description: string;
  enabled: boolean;
}

export interface CustomReportTemplate {
  id: string;
  clubId: string;
  templateName: string;
  includeBmi: boolean;
  includeVisceralFat: boolean;
  includeBodyAge: boolean;
  defaultLanguage: AppLanguage;
}

export interface P12SyntheticStore {
  themes: ClubThemeConfig[];
  branches: ClubBranch[];
  invoices: SaasInvoice[];
  flags: FeatureFlagEntry[];
  reportTemplates: CustomReportTemplate[];
}

function createInitialP12Store(): P12SyntheticStore {
  return {
    themes: [
      {
        clubId: CLUB_A_ID,
        brandDisplayName: 'SVH Nutrition Centre',
        primaryHex: '#153F32',
        secondaryHex: '#29966C',
        customUpiId: 'svhnutrition@upi-demo',
        reportFooterNote: 'Wellness tracking only — not medical advice.',
      },
    ],
    branches: [
      { id: 'br-1', clubId: CLUB_A_ID, branchName: 'Madhapur Main Branch', city: 'Hyderabad', address: 'Plot 12, Madhapur', activeMembersCount: 42, inventoryUnitsCount: 84, isPrimary: true },
      { id: 'br-2', clubId: CLUB_A_ID, branchName: 'Kukatpally Morning Hub', city: 'Hyderabad', address: 'Road 4, KPHB', activeMembersCount: 24, inventoryUnitsCount: 39, isPrimary: false },
    ],
    invoices: [
      { id: 'inv-1', clubId: CLUB_A_ID, invoiceNumber: 'SVH-SAAS-2026-001', planName: 'SVH 360 Pro (Demo)', subtotalPaise: 99900, gstRateBps: 0, gstPaise: 0, totalPaise: 99900, status: 'paid', issuedOn: '2026-12-01', dueOn: '2026-12-08' },
    ],
    flags: [
      { flagKey: 'smartserve_kiosk', description: 'Enable self-service QR check-in kiosk mode', enabled: true },
      { flagKey: 'wellness_passport_pdf', description: 'Enable multilingual printable PDF Wellness Passport', enabled: true },
      { flagKey: 'food_plate_tfjs', description: 'Enable local browser TF.js MobileNet food scanner', enabled: true },
      { flagKey: 'bluetooth_scale_adapter', description: 'Enable experimental Web Bluetooth smart-scale adapter UI', enabled: false },
    ],
    reportTemplates: [
      { id: 'rt-1', clubId: CLUB_A_ID, templateName: 'Standard Weekly Summary', includeBmi: true, includeVisceralFat: true, includeBodyAge: true, defaultLanguage: 'en' },
      { id: 'rt-2', clubId: CLUB_A_ID, templateName: 'Telugu Member Friendly Card', includeBmi: true, includeVisceralFat: true, includeBodyAge: false, defaultLanguage: 'te' },
    ],
  };
}

let p12Store = createInitialP12Store();
export function resetP12Store(): void {
  p12Store = createInitialP12Store();
}

/** Integer-paise invoice calculation with configurable GST basis points (zero floating-point money!). */
export function computeInvoiceTotals(subtotalPaise: number, gstRateBps: number): { subtotalPaise: number; gstPaise: number; totalPaise: number } {
  const cleanSub = Math.max(0, Math.trunc(subtotalPaise));
  const cleanBps = Math.min(2800, Math.max(0, Math.trunc(gstRateBps)));
  const gstPaise = Math.round((cleanSub * cleanBps) / 10000);
  return { subtotalPaise: cleanSub, gstPaise, totalPaise: cleanSub + gstPaise };
}

export const p12Service = {
  async getTheme(clubId: string): Promise<ClubThemeConfig> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('club_themes').select('*').eq('club_id', clubId).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        return {
          clubId: data.club_id,
          brandDisplayName: data.brand_display_name,
          primaryHex: data.primary_hex,
          secondaryHex: data.secondary_hex,
          customUpiId: data.custom_upi_id ?? '',
          reportFooterNote: data.report_footer_note,
        };
      }
      return { clubId, brandDisplayName: 'SVH Nutrition Centre', primaryHex: '#153F32', secondaryHex: '#29966C', customUpiId: '', reportFooterNote: 'Wellness tracking only.' };
    }
    assertDemoAllowed('p12.getTheme');
    const t = p12Store.themes.find((x) => x.clubId === clubId);
    return t ? { ...t } : { clubId, brandDisplayName: 'SVH Nutrition Centre', primaryHex: '#153F32', secondaryHex: '#29966C', customUpiId: '', reportFooterNote: 'Wellness tracking only.' };
  },
  async saveTheme(config: ClubThemeConfig): Promise<ClubThemeConfig> {
    if (!/^#[0-9A-Fa-f]{6}$/.test(config.primaryHex) || !/^#[0-9A-Fa-f]{6}$/.test(config.secondaryHex)) {
      throw new Error('Brand colours must be valid 6-digit hex values.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('club_themes').upsert({
        club_id: config.clubId,
        brand_display_name: config.brandDisplayName.trim(),
        primary_hex: config.primaryHex,
        secondary_hex: config.secondaryHex,
        custom_upi_id: config.customUpiId.trim() || null,
        report_footer_note: config.reportFooterNote,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'club_id' });
      if (error) throw new Error(error.message);
      return { ...config };
    }
    assertDemoAllowed('p12.saveTheme');
    const idx = p12Store.themes.findIndex((x) => x.clubId === config.clubId);
    if (idx >= 0) p12Store.themes[idx] = { ...config };
    else p12Store.themes.push({ ...config });
    return { ...config };
  },
  async listBranches(clubId: string): Promise<ClubBranch[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('club_branches').select('*').eq('club_id', clubId).order('is_primary', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((b) => ({
        id: b.id,
        clubId: b.club_id,
        branchName: b.branch_name,
        city: b.city,
        address: b.address,
        activeMembersCount: Number(b.active_members_count),
        inventoryUnitsCount: Number(b.inventory_units_count),
        isPrimary: Boolean(b.is_primary),
      }));
    }
    assertDemoAllowed('p12.listBranches');
    return p12Store.branches.filter((b) => b.clubId === clubId).map((b) => ({ ...b }));
  },
  async addBranch(clubId: string, input: { branchName: string; city: string; address: string }): Promise<ClubBranch> {
    if (!input.branchName.trim() || !input.city.trim()) throw new Error('Branch name and city are required.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('club_branches').insert({ club_id: clubId, branch_name: input.branchName.trim(), city: input.city.trim(), address: input.address.trim() }).select('*').single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, branchName: data.branch_name, city: data.city, address: data.address, activeMembersCount: Number(data.active_members_count), inventoryUnitsCount: Number(data.inventory_units_count), isPrimary: Boolean(data.is_primary) };
    }
    assertDemoAllowed('p12.addBranch');
    const br: ClubBranch = {
      id: `br-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      branchName: input.branchName.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      activeMembersCount: 0,
      inventoryUnitsCount: 0,
      isPrimary: false,
    };
    p12Store.branches.push(br);
    return { ...br };
  },
  async listInvoices(clubId: string): Promise<SaasInvoice[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('saas_invoices').select('*').eq('club_id', clubId).order('issued_on', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((i) => ({
        id: i.id,
        clubId: i.club_id,
        invoiceNumber: i.invoice_number,
        planName: i.plan_name,
        subtotalPaise: Number(i.subtotal_paise),
        gstRateBps: Number(i.gst_rate_bps),
        gstPaise: Number(i.gst_paise),
        totalPaise: Number(i.total_paise),
        status: i.status,
        issuedOn: i.issued_on,
        dueOn: i.due_on,
      }));
    }
    assertDemoAllowed('p12.listInvoices');
    return p12Store.invoices.filter((i) => i.clubId === clubId).map((i) => ({ ...i }));
  },
  async listFeatureFlags(clubId?: string): Promise<FeatureFlagEntry[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: flags, error } = await supabase.from('feature_flags').select('*').order('flag_key');
      if (error) throw new Error(error.message);
      const { data: overrides } = clubId
        ? await supabase.from('club_feature_flags').select('*').eq('club_id', clubId)
        : { data: [] as Array<{ flag_key: string; enabled: boolean }> };
      return (flags ?? []).map((f) => {
        const ov = (overrides ?? []).find((o) => o.flag_key === f.flag_key);
        return { flagKey: f.flag_key, description: f.description, enabled: ov ? Boolean(ov.enabled) : Boolean(f.default_enabled) };
      });
    }
    assertDemoAllowed('p12.listFeatureFlags');
    return p12Store.flags.map((f) => ({ ...f }));
  },
  async toggleFeatureFlag(flagKey: string, clubId?: string, nextEnabled?: boolean): Promise<FeatureFlagEntry> {
    const supabase = getSupabaseClient();
    if (supabase && clubId) {
      const { error } = await supabase.from('club_feature_flags').upsert({
        club_id: clubId,
        flag_key: flagKey,
        enabled: Boolean(nextEnabled),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'club_id,flag_key' });
      if (error) throw new Error(error.message);
      return { flagKey, description: '', enabled: Boolean(nextEnabled) };
    }
    assertDemoAllowed('p12.toggleFeatureFlag');
    const f = p12Store.flags.find((x) => x.flagKey === flagKey);
    if (!f) throw new Error('Feature flag not found.');
    f.enabled = !f.enabled;
    return { ...f };
  },
  async listReportTemplates(clubId: string): Promise<CustomReportTemplate[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('custom_report_templates').select('*').eq('club_id', clubId);
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: r.id,
        clubId: r.club_id,
        templateName: r.template_name,
        includeBmi: Boolean(r.include_bmi),
        includeVisceralFat: Boolean(r.include_visceral_fat),
        includeBodyAge: Boolean(r.include_body_age),
        defaultLanguage: r.default_language as AppLanguage,
      }));
    }
    assertDemoAllowed('p12.listReportTemplates');
    return p12Store.reportTemplates.filter((r) => r.clubId === clubId).map((r) => ({ ...r }));
  },
  parseBulkImportPreview(csvText: string): { validCount: number; errors: string[]; preview: string[][] } {
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return { validCount: 0, errors: ['Provide header row + at least one data row.'], preview: [] };
    const rows = lines.slice(1).map((line) => line.split(',').map((c) => c.trim()));
    const errors: string[] = [];
    rows.forEach((r, idx) => {
      if (!r[0]) errors.push(`Row ${idx + 2}: missing required identifier/name.`);
    });
    return { validCount: rows.length - errors.length, errors, preview: rows.slice(0, 5) };
  },
};
