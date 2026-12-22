import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, Download, Gift, Settings, ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { isSupabaseConfigured } from '@/lib/supabase';
import { p0Service } from '@/services/p0/p0Service';
import { p1Service } from '@/services/p1/p1Service';
import { p3Service } from '@/services/p3/p3Service';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { EmptyState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';
import type { AppLanguage } from '@/types/domain';
import type { SaleRecord } from '@/types/p1';

export function MyChallengesPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';

  const challengesQuery = useQuery({
    queryKey: ['my-challenges', clubId, session?.user.id],
    queryFn: () => p3Service.listUserChallenges(clubId, session!.user.id),
    enabled: Boolean(clubId && session?.user.id),
  });

  const progressMutation = useMutation({
    mutationFn: ({ challengeId, pct }: { challengeId: string; pct: number }) =>
      p3Service.updateChallengeProgress(clubId, challengeId, session!.user.id, pct),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-challenges', clubId, session?.user.id] });
      toast({ title: 'Challenge progress updated', variant: 'success' });
    },
  });

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#CBE0D5] bg-gradient-to-r from-[#153F32] to-[#1F5C49] p-6 text-white shadow-card">
        <Badge className="mb-2 border-white/20 bg-white/10 text-white">Habit Consistency</Badge>
        <h1 className="text-2xl font-semibold tracking-tight">My Wellness Challenges</h1>
        <p className="mt-1 text-sm text-white/80">
          Track balanced-plate, hydration, and walking consistency with your club community.
        </p>
      </div>

      {challengesQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : (challengesQuery.data ?? []).length === 0 ? (
        <EmptyState title="No challenges available" description="Club challenges appear here once published." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {(challengesQuery.data ?? []).map((chal) => (
            <Card key={chal.id} className={chal.completed ? 'border-brand-secondary bg-[#F1FAF5]' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant={chal.completed ? 'success' : chal.enrolled ? 'default' : 'outline'}>
                    {chal.completed ? 'Completed' : chal.enrolled ? 'Enrolled' : `${chal.durationDays} Days`}
                  </Badge>
                  <Trophy className={`h-4 w-4 ${chal.completed ? 'text-[#D97706]' : 'text-ink-subtle'}`} />
                </div>
                <CardTitle className="pt-1">{chal.title}</CardTitle>
                <CardDescription>{chal.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-xs text-ink-muted">{chal.rulesText}</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-ink">Consistency Progress</span>
                    <span className="tabular-nums font-semibold text-brand-primary">{chal.progressPct}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-brand-secondary transition-all"
                      style={{ width: `${chal.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      progressMutation.mutate({
                        challengeId: chal.id,
                        pct: Math.min(100, chal.progressPct + 25),
                      })
                    }
                  >
                    {chal.enrolled ? 'Log Check-In (+25%)' : 'Join & Start'}
                  </Button>
                  {chal.enrolled && !chal.completed ? (
                    <Button
                      size="sm"
                      onClick={() => progressMutation.mutate({ challengeId: chal.id, pct: 100 })}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Complete
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyOffersPage() {
  const { session } = useAuth();
  const clubId = session?.activeClubId ?? '';

  const offersQuery = useQuery({
    queryKey: ['my-redeemed-offers', clubId, session?.user.id],
    queryFn: () => p3Service.listUserRedeemedOffers(clubId, session!.user.id),
    enabled: Boolean(clubId && session?.user.id),
  });

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">My Redeemed Offers</h1>
        <p className="text-sm text-ink-muted">Offers you have activated from your club dashboard carousel.</p>
      </div>

      {offersQuery.isLoading ? (
        <Skeleton className="h-36 w-full" />
      ) : (offersQuery.data ?? []).length === 0 ? (
        <EmptyState
          title="No redeemed offers yet"
          description="Activate an eligible offer from the promotional carousel on your Dashboard."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(offersQuery.data ?? []).map((off) => (
            <Card key={off.id} className="border-[#D4EDE0] bg-[#EEF9F3]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="success">{off.accentLabel}</Badge>
                  <Gift className="h-4 w-4 text-brand-primary" />
                </div>
                <CardTitle className="pt-1">{off.title}</CardTitle>
                <CardDescription>{off.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-1 text-xs text-ink-muted">
                <p>
                  <strong>Activated:</strong> {formatShortDate(off.redeemedAt)}
                </p>
                <p>
                  <strong>Valid Until:</strong> {formatShortDate(off.endDate)}
                </p>
                <p>
                  <strong>Terms:</strong> {off.termsText}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function MyPaymentsPage() {
  const { session } = useAuth();
  const clubId = session?.activeClubId ?? '';

  const salesQuery = useQuery({
    queryKey: ['my-payments', clubId, session?.user.id, session?.activeRole],
    queryFn: () => p1Service.listSales(clubId, session!.user.id, session!.activeRole),
    enabled: Boolean(clubId && session?.user.id),
  });

  if (!session) return null;

  const downloadReceipt = (sale: SaleRecord) => {
    const content = [
      'SVH 360 — PERSONAL PAYMENT RECEIPT',
      `Receipt No: ${sale.receiptNumber}`,
      `Date: ${formatShortDate(sale.createdAt)}`,
      `Item: ${sale.itemLabel} x ${sale.quantity}`,
      `Amount Paid: ${formatPaiseToInr(sale.totalPaise)}`,
      `Method: ${sale.paymentMethod.toUpperCase()} ${sale.upiReference}`,
      `Status: ${sale.status} (${sale.verificationStatus})`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sale.receiptNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">My Payment History</h1>
        <p className="text-sm text-ink-muted">Membership and club receipts recorded for your account.</p>
      </div>

      {salesQuery.isLoading ? (
        <Skeleton className="h-36 w-full" />
      ) : (salesQuery.data ?? []).length === 0 ? (
        <EmptyState title="No payments recorded" description="Verified club payments and receipts will appear here." />
      ) : (
        <Card>
          <CardContent className="pt-5">
            <div className="space-y-3">
              {(salesQuery.data ?? []).map((sale) => (
                <div
                  key={sale.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-tint text-brand-primary">
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{sale.itemLabel}</p>
                      <p className="text-ink-muted">
                        {sale.receiptNumber} • {formatShortDate(sale.createdAt)} • {sale.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums text-sm font-bold text-ink">{formatPaiseToInr(sale.totalPaise)}</span>
                    <Badge variant={sale.verificationStatus === 'verified' ? 'success' : 'warning'}>
                      {sale.verificationStatus}
                    </Badge>
                    <Button size="sm" variant="outline" onClick={() => downloadReceipt(sale)}>
                      <Download className="h-3.5 w-3.5" />
                      Receipt
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function AccountSettingsPage() {
  const { session, setLanguage } = useAuth();
  const { toast } = useToast();
  const [mfaSetup, setMfaSetup] = React.useState<{ factorId: string; qrCode: string; secret: string } | null>(null);
  const [totpCode, setTotpCode] = React.useState('');
  const [mfaBusy, setMfaBusy] = React.useState(false);

  if (!session) return null;

  const isAdmin = session.activeRole === 'club_admin' || session.activeRole === 'super_admin';
  const liveSupabase = isSupabaseConfigured();

  const handleEnrollMfa = async () => {
    setMfaBusy(true);
    try {
      const setup = await p0Service.enrollAdminMfa();
      setMfaSetup(setup);
      toast({ title: 'Scan QR in Authenticator app', description: 'Enter the 6-digit code to finish enabling TOTP.', variant: 'info' });
    } catch (err) {
      toast({ title: 'MFA enrollment unavailable', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    } finally {
      setMfaBusy(false);
    }
  };

  const handleConfirmEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaSetup) return;
    setMfaBusy(true);
    try {
      await p0Service.confirmAdminMfaEnrollment(session.user.id, mfaSetup.factorId, totpCode);
      setMfaSetup(null);
      setTotpCode('');
      toast({ title: 'Admin TOTP MFA enabled', variant: 'success' });
    } catch (err) {
      toast({ title: 'Verification failed', description: err instanceof Error ? err.message : 'Invalid code', variant: 'error' });
    } finally {
      setMfaBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Account Settings</h1>
        <p className="text-sm text-ink-muted">Language preferences, administrator MFA security, and privacy controls.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-brand-primary" />
              Display &amp; Explanation Language
            </CardTitle>
            <CardDescription>Choose English, Telugu, or Hindi for UI and AI wellness notes.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(
              [
                { code: 'en', label: 'English' },
                { code: 'te', label: 'తెలుగు (Telugu)' },
                { code: 'hi', label: 'हिन्दी (Hindi)' },
              ] as Array<{ code: AppLanguage; label: string }>
            ).map((lang) => (
              <Button
                key={lang.code}
                size="sm"
                variant={session.user.preferredLanguage === lang.code ? 'primary' : 'outline'}
                onClick={() => {
                  setLanguage(lang.code);
                  toast({ title: `Language switched to ${lang.label}`, variant: 'success' });
                }}
              >
                {lang.label}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-primary" />
              Security &amp; Consent Shortcuts
            </CardTitle>
            <CardDescription>
              MFA Status: <strong>{session.user.mfaEnabled ? 'Admin TOTP Enabled' : 'Standard Password'}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" asChild>
                <Link to="/account/privacy">Manage Consents &amp; Data Export</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/account/support">
                  <Sparkles className="h-3.5 w-3.5" />
                  Help &amp; Grievances
                </Link>
              </Button>
            </div>

            {isAdmin ? (
              <div className="space-y-2 border-t border-line pt-3 text-xs">
                <p className="font-semibold text-ink">Administrator TOTP 2FA</p>
                {liveSupabase ? (
                  mfaSetup ? (
                    <form onSubmit={(e) => void handleConfirmEnroll(e)} className="space-y-2">
                      <img src={mfaSetup.qrCode} alt="Authenticator QR code" className="h-36 w-36 rounded border border-line bg-white p-1" />
                      <p className="font-mono text-[11px] text-ink-muted">Secret: {mfaSetup.secret}</p>
                      <Label htmlFor="enroll-totp">Enter 6-digit code</Label>
                      <div className="flex gap-2">
                        <Input
                          id="enroll-totp"
                          inputMode="numeric"
                          maxLength={6}
                          value={totpCode}
                          onChange={(e) => setTotpCode(e.target.value)}
                          required
                        />
                        <Button type="submit" size="sm" disabled={mfaBusy}>
                          Verify
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <Button size="sm" variant="outline" disabled={mfaBusy} onClick={() => void handleEnrollMfa()}>
                      {session.user.mfaEnabled ? 'Add Another TOTP Device' : 'Enroll TOTP Authenticator'}
                    </Button>
                  )
                ) : (
                  <p className="text-ink-muted">
                    Demo mode active: TOTP MFA challenge is active for admin sessions (any 6 digits accepted). Connect live Supabase credentials for real authenticator app QR enrollment.
                  </p>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
