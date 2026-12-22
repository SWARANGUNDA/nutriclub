import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  MessageCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { buildWhatsappDeepLink, p10Service, renderWhatsappTemplate } from '@/services/p10/p10Service';
import { generateDailyBriefing } from '@/features/intelligence/svhIntelligenceEngine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';
import type { AppLanguage } from '@/types/domain';
import type { MarketingChannel } from '@/types/p10';

export function MarketingStudioPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';
  const userId = session?.user.id ?? '';
  const role = session?.activeRole ?? 'club_admin';

  const [phone, setPhone] = React.useState('9000001001');
  const [sampleName, setSampleName] = React.useState('Aarav');
  const [draftChannel, setDraftChannel] = React.useState<MarketingChannel>('instagram_post');
  const [draftLang, setDraftLang] = React.useState<AppLanguage>('en');
  const [draftTitle, setDraftTitle] = React.useState('');
  const [draftBody, setDraftBody] = React.useState('');

  const templatesQuery = useQuery({
    queryKey: ['p10-templates', clubId],
    queryFn: () => p10Service.listTemplates(clubId, role),
    enabled: Boolean(clubId),
  });
  const draftsQuery = useQuery({
    queryKey: ['p10-drafts', clubId],
    queryFn: () => p10Service.listDrafts(clubId, role),
    enabled: Boolean(clubId && role === 'club_admin'),
  });
  const campaignsQuery = useQuery({
    queryKey: ['p10-campaigns', clubId],
    queryFn: () => p10Service.listCampaignMetrics(clubId, role),
    enabled: Boolean(clubId && role === 'club_admin'),
  });
  const prefsQuery = useQuery({
    queryKey: ['p10-notif-prefs', clubId, userId],
    queryFn: () => p10Service.getNotificationPrefs(clubId, userId),
    enabled: Boolean(clubId && userId),
  });

  const briefing = React.useMemo(() => generateDailyBriefing(clubId, 'en'), [clubId]);

  const createDraftMutation = useMutation({
    mutationFn: () =>
      p10Service.createDraft(clubId, role, {
        channel: draftChannel,
        language: draftLang,
        title: draftTitle,
        contentText: draftBody,
      }),
    onSuccess: () => {
      setDraftTitle('');
      setDraftBody('');
      void queryClient.invalidateQueries({ queryKey: ['p10-drafts'] });
      toast({ title: 'Draft saved', description: 'Manual approval required before publishing.', variant: 'success' });
    },
    onError: (e) => toast({ title: 'Error', description: e instanceof Error ? e.message : 'Check fields', variant: 'error' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'published' | 'archived' }) =>
      p10Service.setDraftStatus(clubId, role, userId, id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p10-drafts'] });
      toast({ title: 'Approval status updated', variant: 'success' });
    },
    onError: (e) => toast({ title: 'Blocked', description: e instanceof Error ? e.message : 'Approval required', variant: 'error' }),
  });

  const handleRequestBrowserNotif = async () => {
    const current = prefsQuery.data ?? { userId, clubId, browserPushEnabled: false, checkupReminders: true, offerAlerts: false, challengeUpdates: true };
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    const granted = typeof Notification !== 'undefined' && Notification.permission === 'granted';
    await p10Service.saveNotificationPrefs({ ...current, browserPushEnabled: granted });
    void queryClient.invalidateQueries({ queryKey: ['p10-notif-prefs'] });
    toast({
      title: granted ? 'Browser notifications enabled' : 'Notification preference saved',
      description: granted ? 'Alerts stay local to your browser.' : 'Browser permission not granted; in-app alerts remain active.',
      variant: 'info',
    });
  };

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Communication &amp; Marketing Studio</h1>
        <p className="text-sm text-ink-muted">
          Zero-cost assisted WhatsApp templates (`wa.me`), reactivation cues, browser alerts &amp; approval-gated social drafts for SVH Nutrition Centre.
        </p>
      </div>

      {/* Assisted WhatsApp Templates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="h-4 w-4 text-brand-secondary" />
            Free Assisted WhatsApp Templates (EN / TE / HI)
          </CardTitle>
          <CardDescription>Zero paid WhatsApp APIs — review the rendered message and open WhatsApp manually to approve &amp; send.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input className="max-w-[180px]" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit phone" />
            <Input className="max-w-[180px]" value={sampleName} onChange={(e) => setSampleName(e.target.value)} placeholder="Member name" />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {(templatesQuery.data ?? []).map((tpl) => {
              const rendered = renderWhatsappTemplate(tpl.bodyText, {
                name: sampleName || 'Member',
                slot: '7:30 AM',
                remaining: '12',
                endsOn: '30 Dec 2026',
              });
              const href = buildWhatsappDeepLink(phone, rendered);
              return (
                <div key={tpl.id} className="rounded-xl border border-line bg-canvas/40 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{tpl.title}</span>
                    <Badge variant="outline" className="uppercase">{tpl.language}</Badge>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-ink-muted">{rendered}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-ink-subtle">Manual send confirmation</span>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#157F49] px-2.5 py-1.5 font-semibold text-white hover:bg-[#11643A]"
                    >
                      Open WhatsApp <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Reactivation & Browser Notifications */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-brand-primary" />
              Campaign &amp; Reactivation Intelligence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {(campaignsQuery.data ?? []).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-line p-2.5">
                <div>
                  <p className="font-semibold text-ink">{c.campaignName}</p>
                  <p className="text-ink-muted">{c.channel} • {c.referralCount} referrals</p>
                </div>
                <span className="tabular-nums font-semibold text-brand-primary">
                  {c.leadsGenerated}L → {c.trialsBooked}T → {c.conversions}C
                </span>
              </div>
            ))}
            <div className="rounded-xl border border-[#FDE1CA] bg-[#FFF4EB] p-3">
              <p className="font-semibold text-[#9A3412]">Reactivation Queue ({briefing.inactiveMembers.length})</p>
              <p className="mt-1 text-ink-muted">
                {briefing.inactiveMembers.length === 0
                  ? 'All active members checked in within the last 7 days.'
                  : briefing.inactiveMembers.map((m) => m.name).join(', ')}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BellRing className="h-4 w-4 text-brand-secondary" />
              Configurable Browser Notifications
            </CardTitle>
            <CardDescription>Opt-in alerts without third-party push servers.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-line p-3">
              <span>Status: <strong>{prefsQuery.data?.browserPushEnabled ? 'Enabled' : 'In-App Only'}</strong></span>
              <Button size="sm" variant="outline" onClick={() => void handleRequestBrowserNotif()}>
                Configure Permission
              </Button>
            </div>
            <p className="text-ink-muted">
              Check-up reminders, challenge updates, and opt-in offer alerts are controlled per user in `notification_preferences`.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Marketing Studio with Manual Approval Gate */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Megaphone className="h-4 w-4 text-brand-primary" />
            Marketing Studio (Approval Required)
          </CardTitle>
          <CardDescription>Draft Instagram posts, WhatsApp status text, festival greetings, banners &amp; reel scripts for SVH Nutrition Centre.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <select
              aria-label="Marketing channel"
              className="flex h-10 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary"
              value={draftChannel}
              onChange={(e) => setDraftChannel(e.target.value as MarketingChannel)}
            >
              <option value="instagram_post">Instagram Post Draft</option>
              <option value="whatsapp_status">WhatsApp Status</option>
              <option value="festival_greeting">Festival Greeting</option>
              <option value="banner">Promotional Banner</option>
              <option value="reel_script">Reel Script</option>
            </select>
            <select
              aria-label="Draft language"
              className="flex h-10 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary"
              value={draftLang}
              onChange={(e) => setDraftLang(e.target.value as AppLanguage)}
            >
              <option value="en">English</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
            <Input placeholder="Draft title" value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
          </div>
          <Textarea rows={3} placeholder="Write post / banner / reel script copy (no medical claims)..." value={draftBody} onChange={(e) => setDraftBody(e.target.value)} />
          <Button size="sm" onClick={() => createDraftMutation.mutate()}>
            <Sparkles className="h-4 w-4" />
            Save as Draft
          </Button>

          <div className="grid gap-3 md:grid-cols-2">
            {(draftsQuery.data ?? []).map((d) => (
              <div key={d.id} className="rounded-xl border border-line p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{d.title}</span>
                  <Badge variant={d.approvalStatus === 'approved' || d.approvalStatus === 'published' ? 'success' : 'outline'}>
                    {d.approvalStatus}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] uppercase text-ink-subtle">{d.channel.replace('_', ' ')} • {d.language}</p>
                <p className="mt-2 whitespace-pre-wrap text-ink-muted">{d.contentText}</p>
                <div className="mt-3 flex gap-2">
                  {d.approvalStatus === 'draft' ? (
                    <Button size="sm" variant="outline" onClick={() => statusMutation.mutate({ id: d.id, status: 'approved' })}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Draft
                    </Button>
                  ) : null}
                  {d.approvalStatus === 'approved' ? (
                    <Button size="sm" onClick={() => statusMutation.mutate({ id: d.id, status: 'published' })}>
                      Mark Published
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
