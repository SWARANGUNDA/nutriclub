import { assertDemoAllowed, getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import type { AppLanguage, AppRole } from '@/types/domain';
import type {
  CampaignMetric,
  MarketingChannel,
  MarketingDraft,
  NotificationPreference,
  WhatsappTemplate,
} from '@/types/p10';

export interface P10SyntheticStore {
  templates: WhatsappTemplate[];
  notificationPrefs: NotificationPreference[];
  drafts: MarketingDraft[];
  campaigns: CampaignMetric[];
}

function createInitialP10Store(): P10SyntheticStore {
  return {
    templates: [
      {
        id: 'wt-1',
        clubId: CLUB_A_ID,
        templateKey: 'trial_welcome',
        title: '4-Day Trial Welcome',
        language: 'en',
        bodyText: 'Namaste {{name}}! Welcome to SVH Nutrition Centre. Your 4-day wellness trial starts at {{slot}} tomorrow. Reply if you need directions!',
        requiresApproval: true,
      },
      {
        id: 'wt-2',
        clubId: CLUB_A_ID,
        templateKey: 'trial_welcome',
        title: '4-రోజుల ట్రయల్ స్వాగతం',
        language: 'te',
        bodyText: 'నమస్కారం {{name}}! SVH న్యూట్రిషన్ సెంటర్‌కు స్వాగతం. మీ 4-రోజుల ట్రయల్ రేపు {{slot}} సమయంలో ప్రారంభమవుతుంది.',
        requiresApproval: true,
      },
      {
        id: 'wt-3',
        clubId: CLUB_A_ID,
        templateKey: 'renewal_reminder',
        title: 'Friendly Renewal Reminder',
        language: 'en',
        bodyText: 'Hi {{name}}, your SVH Nutrition Centre monthly wellness pass has {{remaining}} shake servings left and ends on {{endsOn}}. Visit the club to renew!',
        requiresApproval: true,
      },
      {
        id: 'wt-4',
        clubId: CLUB_A_ID,
        templateKey: 'reactivation',
        title: 'We Miss You Check-In',
        language: 'en',
        bodyText: 'Hello {{name}}, we missed seeing you at SVH Nutrition Centre this week! Drop in for a refreshing Afresh & morning chat anytime.',
        requiresApproval: true,
      },
    ],
    notificationPrefs: [],
    drafts: [
      {
        id: 'md-1',
        clubId: CLUB_A_ID,
        channel: 'instagram_post',
        language: 'en',
        title: 'Morning Energy Ritual — SVH Nutrition Centre',
        contentText: 'Start your morning with mindful hydration, balanced nutrition, and a supportive wellness community at SVH Nutrition Centre. #SVHNutritionCentre #HealthyActiveLifestyle (Manual approval required before posting)',
        approvalStatus: 'draft',
        createdAt: new Date(Date.now() - 86400_000).toISOString(),
      },
      {
        id: 'md-2',
        clubId: CLUB_A_ID,
        channel: 'festival_greeting',
        language: 'te',
        title: 'పండుగ శుభాకాంక్షలు — SVH న్యూట్రిషన్ సెంటర్',
        contentText: 'మీకు మరియు మీ కుటుంబానికి ఆనందం, ఆరోగ్యం మరియు ఉత్సాహంతో నిండిన పండుగ శుభాకాంక్షలు! — SVH Nutrition Centre.',
        approvalStatus: 'approved',
        approvedBy: 'u-admin-a',
        createdAt: new Date(Date.now() - 86400_000 * 2).toISOString(),
      },
      {
        id: 'md-3',
        clubId: CLUB_A_ID,
        channel: 'reel_script',
        language: 'en',
        title: '30s Reel Script: Inside Our Morning Club',
        contentText: '[0-5s] Warm welcome shot of SVH Nutrition Centre.\n[5-15s] Preparing a balanced morning shake & herbal Afresh drink.\n[15-25s] Members sharing consistency tips.\n[25-30s] CTA: Book a 4-day introductory trial visit!',
        approvalStatus: 'draft',
        createdAt: new Date().toISOString(),
      },
    ],
    campaigns: [
      { id: 'cmp-1', campaignName: '4-Day Trial Referral Drive', channel: 'WhatsApp Assisted', leadsGenerated: 24, trialsBooked: 12, conversions: 6, referralCount: 9 },
      { id: 'cmp-2', campaignName: 'Sunrise Walk Invite', channel: 'Instagram / Status', leadsGenerated: 16, trialsBooked: 7, conversions: 3, referralCount: 4 },
    ],
  };
}

let p10Store = createInitialP10Store();
export function resetP10Store(): void {
  p10Store = createInitialP10Store();
}

/** Build a free assisted wa.me deep-link (zero paid messaging APIs). */
export function buildWhatsappDeepLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/** Interpolate {{placeholder}} variables into an editable template safely. */
export function renderWhatsappTemplate(bodyText: string, vars: Record<string, string>): string {
  return bodyText.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? `{{${key}}}`);
}

function assertStaff(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin' && role !== 'coach') throw new Error('Access denied: Staff role required.');
}

function assertAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin') throw new Error('Access denied: Club Admin role required.');
}

export const p10Service = {
  async listTemplates(clubId: string, role: Exclude<AppRole, 'public'>): Promise<WhatsappTemplate[]> {
    assertStaff(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase.from('whatsapp_templates').select('*').eq('club_id', clubId).order('template_key');
      if (data && data.length > 0) {
        return data.map((r) => ({
          id: r.id,
          clubId: r.club_id,
          templateKey: r.template_key,
          title: r.title,
          language: r.language as AppLanguage,
          bodyText: r.body_text,
          requiresApproval: Boolean(r.requires_approval),
        }));
      }
    }
    assertDemoAllowed('p10.listTemplates');
    return p10Store.templates.filter((t) => t.clubId === clubId).map((t) => ({ ...t }));
  },

  async saveTemplate(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: Omit<WhatsappTemplate, 'id' | 'clubId'> & { id?: string },
  ): Promise<WhatsappTemplate> {
    assertAdmin(role);
    if (!input.title.trim() || !input.bodyText.trim()) throw new Error('Template title and body are required.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('whatsapp_templates')
        .upsert(
          {
            club_id: clubId,
            template_key: input.templateKey.trim(),
            title: input.title.trim(),
            language: input.language,
            body_text: input.bodyText.trim(),
            requires_approval: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'club_id,template_key,language' },
        )
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, templateKey: data.template_key, title: data.title, language: data.language as AppLanguage, bodyText: data.body_text, requiresApproval: Boolean(data.requires_approval) };
    }
    assertDemoAllowed('p10.saveTemplate');
    const existing = input.id ? p10Store.templates.find((t) => t.id === input.id && t.clubId === clubId) : undefined;
    if (existing) {
      Object.assign(existing, input);
      return { ...existing };
    }
    const created: WhatsappTemplate = {
      id: `wt-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      templateKey: input.templateKey.trim(),
      title: input.title.trim(),
      language: input.language,
      bodyText: input.bodyText.trim(),
      requiresApproval: true,
    };
    p10Store.templates.unshift(created);
    return { ...created };
  },

  async listDrafts(clubId: string, role: Exclude<AppRole, 'public'>): Promise<MarketingDraft[]> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('marketing_drafts').select('*').eq('club_id', clubId).order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((d) => ({
        id: d.id,
        clubId: d.club_id,
        channel: d.channel as MarketingChannel,
        language: d.language as AppLanguage,
        title: d.title,
        contentText: d.content_text,
        approvalStatus: d.approval_status,
        approvedBy: d.approved_by ?? undefined,
        createdAt: d.created_at,
      }));
    }
    assertDemoAllowed('p10.listDrafts');
    return p10Store.drafts.filter((d) => d.clubId === clubId).map((d) => ({ ...d }));
  },

  async createDraft(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: { channel: MarketingChannel; language: AppLanguage; title: string; contentText: string },
  ): Promise<MarketingDraft> {
    assertAdmin(role);
    if (!input.title.trim() || !input.contentText.trim()) throw new Error('Draft title and content are required.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userRes } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('marketing_drafts')
        .insert({
          club_id: clubId,
          channel: input.channel,
          language: input.language,
          title: input.title.trim(),
          content_text: input.contentText.trim(),
          approval_status: 'draft',
          created_by: userRes.user?.id,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, channel: data.channel as MarketingChannel, language: data.language as AppLanguage, title: data.title, contentText: data.content_text, approvalStatus: data.approval_status, createdAt: data.created_at };
    }
    assertDemoAllowed('p10.createDraft');
    const draft: MarketingDraft = {
      id: `md-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      channel: input.channel,
      language: input.language,
      title: input.title.trim(),
      contentText: input.contentText.trim(),
      approvalStatus: 'draft', // Always requires manual approval!
      createdAt: new Date().toISOString(),
    };
    p10Store.drafts.unshift(draft);
    return { ...draft };
  },

  async setDraftStatus(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    actorUserId: string,
    draftId: string,
    status: 'approved' | 'published' | 'archived',
  ): Promise<MarketingDraft> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: cur, error: cErr } = await supabase.from('marketing_drafts').select('*').eq('club_id', clubId).eq('id', draftId).single();
      if (cErr || !cur) throw new Error(cErr?.message ?? 'Marketing draft not found.');
      if (status === 'published' && cur.approval_status !== 'approved') {
        throw new Error('Manual approval is required before publishing any marketing draft.');
      }
      const { data, error } = await supabase
        .from('marketing_drafts')
        .update({ approval_status: status, approved_by: status === 'approved' ? actorUserId : cur.approved_by })
        .eq('club_id', clubId)
        .eq('id', draftId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, channel: data.channel as MarketingChannel, language: data.language as AppLanguage, title: data.title, contentText: data.content_text, approvalStatus: data.approval_status, approvedBy: data.approved_by ?? undefined, createdAt: data.created_at };
    }
    assertDemoAllowed('p10.setDraftStatus');
    const draft = p10Store.drafts.find((d) => d.id === draftId && d.clubId === clubId);
    if (!draft) throw new Error('Marketing draft not found.');
    if (status === 'published' && draft.approvalStatus !== 'approved') {
      throw new Error('Manual approval is required before publishing any marketing draft.');
    }
    draft.approvalStatus = status;
    if (status === 'approved') draft.approvedBy = actorUserId;
    return { ...draft };
  },

  async listCampaignMetrics(clubId: string, role: Exclude<AppRole, 'public'>): Promise<CampaignMetric[]> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      // Derive honest counts from live leads & referrals (zero fake hardcoded numbers!)
      const { data: leads } = await supabase.from('leads').select('source, status').eq('club_id', clubId);
      const { data: refs } = await supabase.from('referrals').select('id').eq('club_id', clubId);
      const rows = leads ?? [];
      const trials = rows.filter((l) => l.status === 'trial_booked' || l.status === 'converted').length;
      const converted = rows.filter((l) => l.status === 'converted').length;
      return [{ id: 'live-leads', campaignName: 'All Club Leads & Referrals', channel: 'Live CRM', leadsGenerated: rows.length, trialsBooked: trials, conversions: converted, referralCount: (refs ?? []).length }];
    }
    assertDemoAllowed('p10.listCampaignMetrics');
    return p10Store.campaigns.map((c) => ({ ...c }));
  },

  async getNotificationPrefs(clubId: string, userId: string): Promise<NotificationPreference> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('notification_preferences').select('*').eq('club_id', clubId).eq('user_id', userId).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        return { userId: data.user_id, clubId: data.club_id, browserPushEnabled: Boolean(data.browser_push_enabled), checkupReminders: Boolean(data.checkup_reminders), offerAlerts: Boolean(data.offer_alerts), challengeUpdates: Boolean(data.challenge_updates) };
      }
      return { userId, clubId, browserPushEnabled: false, checkupReminders: true, offerAlerts: false, challengeUpdates: true };
    }
    assertDemoAllowed('p10.getNotificationPrefs');
    const found = p10Store.notificationPrefs.find((p) => p.clubId === clubId && p.userId === userId);
    return found ? { ...found } : { userId, clubId, browserPushEnabled: false, checkupReminders: true, offerAlerts: false, challengeUpdates: true };
  },

  async saveNotificationPrefs(prefs: NotificationPreference): Promise<NotificationPreference> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('notification_preferences').upsert({
        user_id: prefs.userId,
        club_id: prefs.clubId,
        browser_push_enabled: prefs.browserPushEnabled,
        checkup_reminders: prefs.checkupReminders,
        offer_alerts: prefs.offerAlerts,
        challenge_updates: prefs.challengeUpdates,
      }, { onConflict: 'user_id,club_id' });
      if (error) throw new Error(error.message);
      return { ...prefs };
    }
    assertDemoAllowed('p10.saveNotificationPrefs');
    const idx = p10Store.notificationPrefs.findIndex((p) => p.clubId === prefs.clubId && p.userId === prefs.userId);
    if (idx >= 0) p10Store.notificationPrefs[idx] = { ...prefs };
    else p10Store.notificationPrefs.push({ ...prefs });
    return { ...prefs };
  },
};
