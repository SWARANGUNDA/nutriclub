import * as React from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Share2, X } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p3Service } from '@/services/p3/p3Service';
import { formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { QrCodeCard } from '@/components/shared/QrCodeCard';
import { useToast } from '@/components/shared/ToastProvider';

export function AdminCommunityPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';

  const [offerTitle, setOfferTitle] = React.useState('');
  const [offerDesc, setOfferDesc] = React.useState('');
  const [chalTitle, setChalTitle] = React.useState('');
  const [chalRules, setChalRules] = React.useState('');
  const [leadNotesDraft, setLeadNotesDraft] = React.useState<Record<string, string>>({});

  const campaignsQuery = useQuery({
    queryKey: ['admin-campaigns', clubId],
    queryFn: () => p3Service.listAllClubCampaigns(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const toggleOfferMutation = useMutation({
    mutationFn: (offerId: string) => p3Service.toggleOfferActive(clubId, 'club_admin', offerId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-campaigns', clubId] });
      toast({ title: 'Offer visibility updated', variant: 'success' });
    },
  });

  const toggleChallengeMutation = useMutation({
    mutationFn: (challengeId: string) => p3Service.toggleChallengeActive(clubId, 'club_admin', challengeId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-campaigns', clubId] });
      toast({ title: 'Challenge visibility updated', variant: 'success' });
    },
  });

  const storiesQuery = useQuery({
    queryKey: ['admin-stories', clubId],
    queryFn: () => p3Service.listClubStoriesForModeration(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const leadsQuery = useQuery({
    queryKey: ['admin-leads', clubId],
    queryFn: () => p3Service.listLeads(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const coachesQuery = useQuery({
    queryKey: ['admin-coaches', clubId],
    queryFn: () => p1Service.listCoaches(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const referralQuery = useQuery({
    queryKey: ['admin-referral', clubId, session?.user.id],
    queryFn: () => p3Service.getOrCreateReferralCode(clubId, session!.user.id, session!.user.fullName),
    enabled: Boolean(clubId && session?.user.id),
  });

  const createOfferMutation = useMutation({
    mutationFn: () =>
      p3Service.createOffer(clubId, 'club_admin', {
        title: offerTitle,
        description: offerDesc,
        accentLabel: 'CLUB OFFER',
        startDate: '2026-12-01',
        endDate: '2027-03-31',
        eligibility: 'All Active Members',
        redemptionLimit: 100,
        termsText: 'Configurable club offer terms',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-campaigns', clubId] });
      toast({ title: 'Offer published to dashboard carousel', variant: 'success' });
      setOfferTitle('');
      setOfferDesc('');
    },
  });

  const createChallengeMutation = useMutation({
    mutationFn: () =>
      p3Service.createChallenge(clubId, 'club_admin', {
        title: chalTitle,
        description: chalRules,
        durationDays: 14,
        rulesText: chalRules,
        startDate: '2026-12-01',
        endDate: '2027-03-31',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-campaigns', clubId] });
      toast({ title: 'Challenge published', variant: 'success' });
      setChalTitle('');
      setChalRules('');
    },
    onError: (err) => {
      toast({ title: 'Challenge blocked', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  const moderateStoryMutation = useMutation({
    mutationFn: ({ storyId, status }: { storyId: string; status: 'approved' | 'rejected' }) =>
      p3Service.moderateStory(clubId, 'club_admin', storyId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-stories', clubId] });
      toast({ title: 'Story moderation updated', variant: 'success' });
    },
  });

  const updateLeadMutation = useMutation({
    mutationFn: ({ leadId, status }: { leadId: string; status: 'contacted' | 'converted' }) =>
      p3Service.updateLeadStatus(clubId, 'club_admin', leadId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-leads', clubId] });
      toast({ title: 'Lead status updated', variant: 'success' });
    },
  });

  const assignCoachMutation = useMutation({
    mutationFn: ({ leadId, coachId, notes }: { leadId: string; coachId: string | null; notes?: string }) =>
      p3Service.assignLeadCoach(clubId, 'club_admin', leadId, coachId, notes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-leads', clubId] });
      toast({ title: 'Lead updated', variant: 'success' });
    },
  });

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Community, Campaigns &amp; Lead CRM</h1>
        <p className="text-sm text-ink-muted">
          Manage dashboard carousel offers &amp; challenges, moderate Result Stories, QR referral cards, and trial leads.
        </p>
      </div>

      <Tabs.Root defaultValue="campaigns" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'campaigns', label: 'Offers & Challenges' },
            { value: 'stories', label: 'Story Moderation' },
            { value: 'leads', label: 'Leads CRM & QR Referrals' },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="rounded-xl px-3.5 py-1.5 text-sm font-medium text-ink-muted data-[state=active]:bg-[#153F32] data-[state=active]:text-white"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="campaigns" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Publish Club Offer</CardTitle>
              <CardDescription>Displayed automatically in the Customer/Coach dashboard carousel.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createOfferMutation.mutate();
                }}
                className="space-y-3"
              >
                <Label htmlFor="off-title">Offer Title</Label>
                <Input id="off-title" required value={offerTitle} onChange={(e) => setOfferTitle(e.target.value)} />
                <Label htmlFor="off-desc">Description</Label>
                <Input id="off-desc" required value={offerDesc} onChange={(e) => setOfferDesc(e.target.value)} />
                <Button type="submit">Publish Offer</Button>
              </form>
              <div className="space-y-2 pt-3 text-xs">
                {(campaignsQuery.data?.offers ?? []).map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-canvas px-3 py-2">
                    <span className="font-medium text-ink">{o.title}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">
                        {o.redemptionsCount}/{o.redemptionLimit}
                      </Badge>
                      <Button size="sm" variant="outline" onClick={() => toggleOfferMutation.mutate(o.id)}>
                        {o.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Publish Healthy Habit Challenge</CardTitle>
              <CardDescription>Unsafe rapid weight-loss competitions are blocked automatically.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createChallengeMutation.mutate();
                }}
                className="space-y-3"
              >
                <Label htmlFor="ch-title">Challenge Title</Label>
                <Input id="ch-title" required value={chalTitle} onChange={(e) => setChalTitle(e.target.value)} />
                <Label htmlFor="ch-rules">Participation Rules</Label>
                <Input id="ch-rules" required value={chalRules} onChange={(e) => setChalRules(e.target.value)} />
                <Button type="submit">Publish Challenge</Button>
              </form>
              <div className="space-y-2 pt-3 text-xs">
                {(campaignsQuery.data?.challenges ?? []).map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-canvas px-3 py-2">
                    <span className="font-medium text-ink">{c.title}</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{c.participantsCount} joined</Badge>
                      <Button size="sm" variant="outline" onClick={() => toggleChallengeMutation.mutate(c.id)}>
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="stories">
          <Card>
            <CardHeader>
              <CardTitle>Result Story Moderation Queue</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(storiesQuery.data ?? []).map((s) => (
                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3 text-xs">
                  <div className="max-w-xl space-y-2">
                    <p className="font-semibold text-ink">
                      {s.title} <span className="font-normal text-ink-muted">by {s.authorDisplayName}</span>
                    </p>
                    <p className="text-ink-muted">{s.storyText}</p>
                    {s.hasPhotos && (s.beforePhotoDataUrl || s.afterPhotoDataUrl) ? (
                      <div className="flex gap-2">
                        {s.beforePhotoDataUrl ? (
                          <img src={s.beforePhotoDataUrl} alt="Submitted before" className="h-16 w-20 rounded object-cover" />
                        ) : null}
                        {s.afterPhotoDataUrl ? (
                          <img src={s.afterPhotoDataUrl} alt="Submitted after" className="h-16 w-20 rounded object-cover" />
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {s.reportedCount > 0 ? (
                      <Badge variant="error">Reported ({s.reportedCount})</Badge>
                    ) : null}
                    <Badge variant={s.moderationStatus === 'approved' ? 'success' : 'warning'}>
                      {s.moderationStatus}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => moderateStoryMutation.mutate({ storyId: s.id, status: 'approved' })}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => moderateStoryMutation.mutate({ storyId: s.id, status: 'rejected' })}
                    >
                      <X className="h-3.5 w-3.5 text-semantic-error" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="leads" className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Trial Bookings &amp; Lead CRM</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {(leadsQuery.data ?? []).map((lead) => (
                <div key={lead.id} className="space-y-2 rounded-xl border border-line bg-canvas p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">
                        {lead.fullName} ({lead.phone})
                      </p>
                      <p className="text-ink-muted">
                        Source: {lead.source} • Preferred Trial: {formatShortDate(lead.preferredTrialDate)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Assign coach"
                        value={lead.assignedCoachId ?? ''}
                        onChange={(e) =>
                          assignCoachMutation.mutate({
                            leadId: lead.id,
                            coachId: e.target.value || null,
                          })
                        }
                        className="h-8 rounded-md border border-line bg-surface px-2 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {(coachesQuery.data ?? []).map((co) => (
                          <option key={co.id} value={co.id}>
                            {co.fullName}
                          </option>
                        ))}
                      </select>
                      <Badge variant={lead.status === 'converted' ? 'success' : 'info'}>{lead.status}</Badge>
                      {lead.status !== 'converted' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateLeadMutation.mutate({ leadId: lead.id, status: 'converted' })}
                        >
                          Mark Converted
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      className="h-8 text-xs"
                      placeholder="Follow-up notes..."
                      value={leadNotesDraft[lead.id] ?? lead.notes}
                      onChange={(e) => setLeadNotesDraft((prev) => ({ ...prev, [lead.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        assignCoachMutation.mutate({
                          leadId: lead.id,
                          coachId: lead.assignedCoachId,
                          notes: leadNotesDraft[lead.id] ?? lead.notes,
                        })
                      }
                    >
                      Save Note
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-brand-primary" />
                Referral QR Invitation Card
              </CardTitle>
              <CardDescription>Invitation tracking only (zero recruitment-based pay).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {referralQuery.data ? (
                <>
                  <QrCodeCard
                    value={`${window.location.origin}/book-trial?ref=${referralQuery.data.referralCode}`}
                    title="Scan to Book a 4-Day Trial"
                    subtitle={`Converted Trials: ${referralQuery.data.conversionsCount}`}
                    codeLabel={referralQuery.data.referralCode}
                  />
                </>
              ) : null}
            </CardContent>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
