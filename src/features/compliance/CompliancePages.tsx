import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, ShieldCheck, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/providers/AuthProvider';
import { p0Service } from '@/services/p0/p0Service';
import {
  dataRequestSchema,
  profileUpdateSchema,
  supportTicketSchema,
  type DataRequestInput,
  type ProfileUpdateInput,
  type SupportTicketInput,
} from '@/schemas/p0';
import { formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';
import type { ConsentCategory } from '@/types/domain';

const OPTIONAL_CONSENTS: Array<{
  category: Exclude<ConsentCategory, 'necessary'>;
  label: string;
  description: string;
}> = [
  {
    category: 'coach_health_access',
    label: 'Coach Access to Body Composition Reports',
    description: 'Allow your assigned nutrition coach to review body metrics and weekly progress.',
  },
  {
    category: 'ai_processing',
    label: 'AI Wellness Explanations & Analysis',
    description: 'Allow deterministic & local/approved AI processing for multilingual report explanations.',
  },
  {
    category: 'promotional_comms',
    label: 'Club Offers & Challenge Announcements',
    description: 'Receive in-app notifications about club offers and wellness challenges.',
  },
  {
    category: 'public_stories',
    label: 'Published Result Stories',
    description: 'Allow moderated publication of your approved story on the club website.',
  },
  {
    category: 'before_after_photos',
    label: 'Before-and-After Photographs',
    description: 'Explicit permission to attach before-and-after photos to an approved Result Story.',
  },
];

export function ProfilePage() {
  const { session, updateProfile } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    values: session
      ? {
          fullName: session.user.fullName,
          phone: session.user.phone,
          preferredLanguage: session.user.preferredLanguage,
        }
      : undefined,
  });

  if (!session) return null;

  const onSubmit = async (values: ProfileUpdateInput) => {
    try {
      await updateProfile(values);
      toast({ title: 'Profile saved', description: 'Language and profile details updated.', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to save',
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">My Profile & Preferences</h1>
        <p className="text-sm text-ink-muted">Manage your personal contact details, language preference, and club roles.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="prof-name">Full Name</Label>
                <Input id="prof-name" {...register('fullName')} />
                {errors.fullName ? <p className="text-xs text-semantic-error">{errors.fullName.message}</p> : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-phone">Phone</Label>
                  <Input id="prof-phone" {...register('phone')} />
                  {errors.phone ? <p className="text-xs text-semantic-error">{errors.phone.message}</p> : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-lang">Language Preference</Label>
                  <select
                    id="prof-lang"
                    className="flex h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink"
                    {...register('preferredLanguage')}
                  >
                    <option value="en">English</option>
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>
              </div>

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save profile'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Club Memberships & Security</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Email</span>
              <span className="font-medium text-ink">{session.user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">MFA Status</span>
              <Badge variant={session.user.mfaEnabled ? 'success' : 'outline'}>
                {session.user.mfaEnabled ? 'Enabled' : 'Standard'}
              </Badge>
            </div>
            <div className="border-t border-line pt-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-subtle">Authorised Roles</p>
              <div className="space-y-1.5">
                {session.memberships.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded bg-canvas px-2.5 py-1.5 text-xs">
                    <span>{m.clubName}</span>
                    <Badge variant="default" className="capitalize">
                      {m.role.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function PrivacyConsentPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [withdrawTarget, setWithdrawTarget] = React.useState<ConsentCategory | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);

  const clubId = session?.activeClubId ?? session?.memberships[0]?.clubId ?? null;

  const policiesQuery = useQuery({
    queryKey: ['policies'],
    queryFn: () => p0Service.getActivePolicies(),
  });

  const consentsQuery = useQuery({
    queryKey: ['consents', clubId, session?.user.id],
    queryFn: () => p0Service.getConsents(clubId!, session!.user.id),
    enabled: Boolean(clubId && session?.user.id),
  });

  const requestsQuery = useQuery({
    queryKey: ['data-requests', clubId, session?.user.id, session?.activeRole],
    queryFn: () => p0Service.getDataRequests(clubId!, session!.user.id, session!.activeRole),
    enabled: Boolean(clubId && session?.user.id),
  });

  const toggleConsentMutation = useMutation({
    mutationFn: ({ category, granted }: { category: ConsentCategory; granted: boolean }) =>
      p0Service.setConsent(clubId!, session!.user.id, category, granted, policiesQuery.data?.[0]?.id ?? null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['consents', clubId, session?.user.id] });
      toast({ title: 'Consent preference recorded', variant: 'success' });
      setWithdrawTarget(null);
    },
    onError: (err) => {
      toast({
        title: 'Consent update failed',
        description: err instanceof Error ? err.message : 'Unable to update consent',
        variant: 'error',
      });
    },
  });

  const submitDataRequestMutation = useMutation({
    mutationFn: (input: DataRequestInput) => p0Service.submitDataRequest(clubId!, session!.user.id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['data-requests', clubId, session?.user.id] });
      toast({ title: 'Data request logged', variant: 'success' });
      setDeleteDialogOpen(false);
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<DataRequestInput>({
    resolver: zodResolver(dataRequestSchema),
    defaultValues: { requestType: 'deletion', reason: '' },
  });

  if (!session) return null;

  const latestConsentState = (category: ConsentCategory): boolean => {
    const match = consentsQuery.data?.find((c) => c.category === category);
    return match ? match.granted : category === 'necessary';
  };

  const handleExportDownload = async () => {
    if (!clubId) return;
    const payload = await p0Service.buildPersonalExportPackage(clubId, session.user.id);
    await submitDataRequestMutation.mutateAsync({
      requestType: 'export',
      reason: 'User-initiated personal data JSON export',
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `svh360-data-export-${session.user.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{t('compliance.title')}</h1>
          <p className="text-sm text-ink-muted">
            Granular digital consent, draft legal notices, data export, and account deletion requests.
          </p>
        </div>
        <Badge variant="warning">{t('compliance.draftNotice')}</Badge>
      </div>

      {!clubId ? (
        <EmptyState
          title="No club membership context"
          description="Club-scoped consents apply to customer and coach club memberships."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t('compliance.necessaryTitle')}</CardTitle>
              <CardDescription>Required for club attendance, membership validity, and account security.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-md border border-line bg-canvas p-3.5">
                <div>
                  <p className="text-sm font-medium text-ink">Core Club Service & Account Security</p>
                  <p className="text-xs text-ink-muted">Always active while your club account remains open.</p>
                </div>
                <Badge variant="success">Active</Badge>
              </div>

              <div className="pt-2">
                <h4 className="mb-3 text-sm font-semibold text-ink">{t('compliance.optionalTitle')}</h4>
                {consentsQuery.isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : (
                  <div className="space-y-3">
                    {OPTIONAL_CONSENTS.map((item) => {
                      const granted = latestConsentState(item.category);
                      return (
                        <div
                          key={item.category}
                          className="flex items-start justify-between gap-3 rounded-md border border-line p-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-ink">{item.label}</p>
                            <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>
                          </div>
                          <Button
                            size="sm"
                            variant={granted ? 'outline' : 'primary'}
                            onClick={() => {
                              if (granted) {
                                setWithdrawTarget(item.category);
                              } else {
                                toggleConsentMutation.mutate({ category: item.category, granted: true });
                              }
                            }}
                          >
                            {granted ? 'Withdraw' : 'Grant'}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Personal Data Export & Account Deletion</CardTitle>
                <CardDescription>Exercise your data rights with full request tracking.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => void handleExportDownload()}>
                    <Download className="h-4 w-4" />
                    {t('compliance.exportData')}
                  </Button>
                  <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                    <Trash2 className="h-4 w-4" />
                    {t('compliance.deleteAccount')}
                  </Button>
                </div>

                <div className="pt-3">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-subtle">
                    Consent & Request History
                  </p>
                  {requestsQuery.data && requestsQuery.data.length > 0 ? (
                    <ul className="space-y-2 text-xs">
                      {requestsQuery.data.map((r) => (
                        <li key={r.id} className="flex items-center justify-between rounded bg-canvas px-3 py-2">
                          <span className="capitalize">
                            {r.requestType} — {formatDateTime(r.createdAt)}
                          </span>
                          <Badge variant={r.status === 'completed' ? 'success' : 'warning'}>{r.status}</Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-ink-muted">No export or deletion requests submitted yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Versioned Legal & AI Notices (Drafts)</CardTitle>
                <CardDescription>
                  Clearly marked draft policies pending professional Indian legal review.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {policiesQuery.isError ? (
                  <ErrorState description="Could not load policy notices." onRetry={() => void policiesQuery.refetch()} />
                ) : (
                  (policiesQuery.data ?? []).map((p) => (
                    <div key={p.id} className="rounded-md border border-line bg-canvas p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                          <FileText className="h-4 w-4 text-brand-primary" />
                          {p.title}
                        </span>
                        <Badge variant="outline">{p.version}</Badge>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{p.contentMd}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        onOpenChange={(open) => {
          if (!open) setWithdrawTarget(null);
        }}
        title="Withdraw optional consent?"
        description="Withdrawing this consent will immediately disable the corresponding optional sharing or processing feature. You may re-grant it anytime."
        confirmLabel="Confirm withdrawal"
        destructive
        isLoading={toggleConsentMutation.isPending}
        onConfirm={() => {
          if (withdrawTarget) {
            toggleConsentMutation.mutate({ category: withdrawTarget, granted: false });
          }
        }}
      />

      {deleteDialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Submit Account Deletion Request</CardTitle>
              <CardDescription>
                Financial & statutory audit records may remain anonymised where legally required.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) =>
                  void handleSubmit((vals) => {
                    submitDataRequestMutation.mutate(vals);
                    reset();
                  })(e)
                }
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="del-reason">Reason for deletion</Label>
                  <Textarea id="del-reason" {...register('reason')} />
                  {errors.reason ? <p className="text-xs text-semantic-error">{errors.reason.message}</p> : null}
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="destructive" disabled={submitDataRequestMutation.isPending}>
                    Submit Deletion Request
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export function SupportPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const ticketsQuery = useQuery({
    queryKey: ['support-tickets', session?.activeClubId, session?.user.id, session?.activeRole],
    queryFn: () => p0Service.getSupportTickets(session!.activeClubId, session!.user.id, session!.activeRole),
    enabled: Boolean(session),
  });

  const createMutation = useMutation({
    mutationFn: (input: SupportTicketInput) =>
      p0Service.createSupportTicket(session!.activeClubId, session!.user.id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      toast({ title: 'Ticket submitted', description: 'Your support/grievance ticket has been recorded.', variant: 'success' });
      reset();
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupportTicketInput>({
    resolver: zodResolver(supportTicketSchema),
    defaultValues: { category: 'privacy_grievance', priority: 'normal' },
  });

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{t('compliance.grievanceTitle')}</h1>
        <p className="text-sm text-ink-muted">Submit privacy grievances, technical issues, or billing questions.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Create Support or Grievance Ticket</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSubmit((vals) => createMutation.mutate(vals))(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="t-cat">Category</Label>
                  <select
                    id="t-cat"
                    className="flex h-10 w-full rounded-md border border-line bg-surface px-3 text-sm"
                    {...register('category')}
                  >
                    <option value="privacy_grievance">Privacy Grievance</option>
                    <option value="technical">Technical Issue</option>
                    <option value="billing">Billing</option>
                    <option value="general">General Feedback</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="t-prio">Priority</Label>
                  <select
                    id="t-prio"
                    className="flex h-10 w-full rounded-md border border-line bg-surface px-3 text-sm"
                    {...register('priority')}
                  >
                    <option value="low">Low</option>
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="t-subj">Subject</Label>
                <Input id="t-subj" {...register('subject')} />
                {errors.subject ? <p className="text-xs text-semantic-error">{errors.subject.message}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="t-msg">Details</Label>
                <Textarea id="t-msg" {...register('message')} />
                {errors.message ? <p className="text-xs text-semantic-error">{errors.message.message}</p> : null}
              </div>

              <Button type="submit" disabled={createMutation.isPending}>
                Submit Ticket
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            {ticketsQuery.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : ticketsQuery.data && ticketsQuery.data.length > 0 ? (
              <div className="space-y-2.5">
                {ticketsQuery.data.map((ticket) => (
                  <div key={ticket.id} className="rounded-md border border-line bg-canvas p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">{ticket.subject}</span>
                      <Badge variant={ticket.status === 'resolved' ? 'success' : 'info'}>{ticket.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {ticket.category.replace('_', ' ')} • {formatDateTime(ticket.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No tickets yet" description="Submit a ticket if you need help or want to file a privacy grievance." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AdminComplianceConsole() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const auditQuery = useQuery({
    queryKey: ['audit-logs', session?.activeClubId, session?.activeRole],
    queryFn: () => p0Service.getAuditLogs(session!.activeClubId, session!.activeRole),
    enabled: Boolean(session && (session.activeRole === 'club_admin' || session.activeRole === 'super_admin')),
  });

  const retentionQuery = useQuery({
    queryKey: ['retention', session?.activeClubId],
    queryFn: () => p0Service.getRetentionPolicies(session!.activeClubId!, session!.activeRole),
    enabled: Boolean(session && session.activeRole === 'club_admin' && session.activeClubId),
  });

  const dataRequestsQueueQuery = useQuery({
    queryKey: ['admin-data-requests', session?.activeClubId],
    queryFn: () => p0Service.getDataRequests(session!.activeClubId!, session!.user.id, 'club_admin'),
    enabled: Boolean(session && session.activeRole === 'club_admin' && session.activeClubId),
  });

  const resolveRequestMutation = useMutation({
    mutationFn: ({ requestId, status }: { requestId: string; status: 'completed' | 'rejected' }) =>
      p0Service.resolveDataRequest(session!.activeClubId!, session!.activeRole, requestId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-data-requests', session?.activeClubId] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
      toast({ title: 'Data request updated', variant: 'success' });
    },
  });

  const updateRetentionMutation = useMutation({
    mutationFn: ({ category, days, purge }: { category: 'body_reports' | 'financial_records'; days: number; purge: boolean }) =>
      p0Service.updateRetentionPolicy(session!.activeClubId!, session!.activeRole, category, days, purge),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['retention', session?.activeClubId] });
      toast({ title: 'Retention policy updated', variant: 'success' });
    },
  });

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-brand-primary" />
        <h2 className="text-lg font-semibold text-ink">Administrative Audit Logs & Retention</h2>
      </div>

      {session.activeRole === 'club_admin' && retentionQuery.data ? (
        <Card>
          <CardHeader>
            <CardTitle>Club Data Retention Configuration</CardTitle>
            <CardDescription>Zero-cost storage optimisation: auto-purge raw scan images after confirmation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {retentionQuery.data.map((rp) => (
              <div key={rp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line p-3 text-sm">
                <div>
                  <p className="font-medium capitalize text-ink">{rp.dataCategory.replace('_', ' ')}</p>
                  <p className="text-xs text-ink-muted">
                    Retain {rp.retainDays} days • Auto-purge raw images: {rp.autoPurgeImages ? 'Yes' : 'No'}
                  </p>
                </div>
                {rp.dataCategory === 'body_reports' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateRetentionMutation.mutate({
                        category: 'body_reports',
                        days: rp.retainDays === 1095 ? 730 : 1095,
                        purge: !rp.autoPurgeImages,
                      })
                    }
                  >
                    Toggle Image Auto-Purge
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {session.activeRole === 'club_admin' ? (
        <Card>
          <CardHeader>
            <CardTitle>Member Data Export &amp; Deletion Queue</CardTitle>
            <CardDescription>Process DPDP member data requests with audit trail logging.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {(dataRequestsQueueQuery.data ?? []).length === 0 ? (
              <p className="text-ink-muted">No pending member data requests.</p>
            ) : (
              (dataRequestsQueueQuery.data ?? []).map((req) => (
                <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas p-3">
                  <div>
                    <span className="font-semibold uppercase text-ink">{req.requestType}</span> • {req.reason} (
                    {formatDateTime(req.createdAt)})
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={req.status === 'completed' ? 'success' : req.status === 'rejected' ? 'error' : 'warning'}>
                      {req.status}
                    </Badge>
                    {req.status === 'pending' ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resolveRequestMutation.mutate({ requestId: req.id, status: 'completed' })}
                        >
                          Complete
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => resolveRequestMutation.mutate({ requestId: req.id, status: 'rejected' })}
                        >
                          Reject
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Sanitised Audit Trail (Zero PHI)</CardTitle>
          <CardDescription>Scoped strictly to your authorised tenant or platform boundary.</CardDescription>
        </CardHeader>
        <CardContent>
          {auditQuery.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : auditQuery.data && auditQuery.data.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-ink-muted">
                    <th className="py-2 pr-4 font-medium">Action</th>
                    <th className="py-2 pr-4 font-medium">Entity</th>
                    <th className="py-2 pr-4 font-medium">Actor</th>
                    <th className="py-2 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {auditQuery.data.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-mono text-brand-primary">{log.action}</td>
                      <td className="py-2.5 pr-4 text-ink">{log.entityType}</td>
                      <td className="py-2.5 pr-4 text-ink-muted">{log.actorName}</td>
                      <td className="py-2.5 text-ink-muted">{formatDateTime(log.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No audit events" description="Security and administrative events appear here." />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
