import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Lock, ShieldAlert, UserCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/providers/AuthProvider';
import { p0Service } from '@/services/p0/p0Service';
import { isDemoModeEnabled } from '@/lib/supabase';
import {
  loginSchema,
  registerCustomerSchema,
  type LoginInput,
  type RegisterCustomerInput,
} from '@/schemas/p0';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/shared/ToastProvider';

function roleLandingPath(role: string): string {
  if (role === 'super_admin') return '/platform/overview';
  if (role === 'club_admin') return '/admin/dashboard';
  return '/app/dashboard';
}

export function LoginPage() {
  const { t } = useTranslation();
  const { signIn, signInDemo } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [resetEmail, setResetEmail] = React.useState('');
  const [showReset, setShowReset] = React.useState(false);

  const { data: demoUsers = [] } = useQuery({
    queryKey: ['demo-users'],
    queryFn: () => p0Service.listDemoUsers(),
    enabled: isDemoModeEnabled(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginInput) => {
    try {
      const next = await signIn(values.email, values.password);
      toast({ title: 'Signed in', description: `Welcome back, ${next.user.fullName}`, variant: 'success' });
      navigate(roleLandingPath(next.activeRole));
    } catch (err) {
      toast({
        title: 'Sign-in failed',
        description: err instanceof Error ? err.message : 'Invalid credentials',
        variant: 'error',
      });
    }
  };

  const handleDemoLogin = async (userId: string) => {
    try {
      const next = await signInDemo(userId);
      toast({ title: 'Demo session started', description: next.user.fullName, variant: 'info' });
      navigate(roleLandingPath(next.activeRole));
    } catch (err) {
      toast({
        title: 'Demo login error',
        description: err instanceof Error ? err.message : 'Failed',
        variant: 'error',
      });
    }
  };

  const handleRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await p0Service.requestPasswordRecovery(resetEmail);
      toast({
        title: 'Recovery instructions sent',
        description: 'If an account matches this email, password reset instructions have been queued.',
        variant: 'success',
      });
      setShowReset(false);
    } catch (err) {
      toast({
        title: 'Recovery failed',
        description: err instanceof Error ? err.message : 'Check email address',
        variant: 'error',
      });
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 py-4 lg:grid-cols-12">
      <Card className="overflow-hidden lg:col-span-6">
        <div className="border-b border-line bg-gradient-to-r from-[#153F32] to-[#1F5C49] p-6 text-white">
          <Badge className="mb-2 border-white/20 bg-white/10 text-white">Secure Multi-Tenant Access</Badge>
          <h1 className="text-xl font-semibold">{t('auth.welcomeTitle')}</h1>
          <p className="mt-1 text-xs text-white/80">{t('auth.welcomeSubtitle')}</p>
        </div>
        <CardContent className="pt-6">
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">{t('auth.email')}</Label>
              <Input id="login-email" type="email" autoComplete="email" {...register('email')} />
              {errors.email ? <p className="text-xs text-semantic-error">{errors.email.message}</p> : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">{t('auth.password')}</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
              />
              {errors.password ? <p className="text-xs text-semantic-error">{errors.password.message}</p> : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => setShowReset((v) => !v)}
                className="font-medium text-brand-primary hover:underline"
              >
                {t('auth.forgotPassword')}
              </button>
              <div className="flex items-center gap-3">
                <Link to="/onboard-club" className="font-medium text-brand-primary hover:underline">
                  Onboard a Club
                </Link>
                <Link to="/register" className="font-medium text-brand-secondary hover:underline">
                  {t('auth.createAccount')}
                </Link>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <Lock className="h-4 w-4" />
              {isSubmitting ? t('common.loading') : t('auth.signIn')}
            </Button>
          </form>

          {showReset ? (
            <form onSubmit={(e) => void handleRecovery(e)} className="mt-5 space-y-3 rounded-md border border-line bg-canvas p-3.5">
              <Label htmlFor="recovery-email">Recovery email</Label>
              <Input
                id="recovery-email"
                type="email"
                placeholder="member@example.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
              <Button type="submit" variant="outline" size="sm" className="w-full">
                Send password reset link
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      {isDemoModeEnabled() ? (
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-line bg-brand-tint/35">
            <div className="flex items-center justify-between">
              <CardTitle>{t('auth.quickSwitch')}</CardTitle>
              <Badge variant="warning">Synthetic Only</Badge>
            </div>
            <CardDescription>
              Test multi-tenant isolation across two independent clubs (SVH Hyderabad &amp; VitalGreen Vijayawada) and all 4 roles.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            {demoUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => void handleDemoLogin(u.id)}
                className="flex w-full items-center justify-between rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-left transition-all hover:border-brand-secondary hover:bg-brand-tint/45 hover:shadow-sm"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{u.fullName}</p>
                  <p className="text-xs text-ink-muted">{u.email}</p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-primary shadow-sm">
                  <UserCheck className="h-4 w-4" />
                </span>
              </button>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export function RegisterPage() {
  const { registerCustomer } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const { data: clubs = [] } = useQuery({
    queryKey: ['active-clubs'],
    queryFn: () => p0Service.listActiveClubs(),
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterCustomerInput>({
    resolver: zodResolver(registerCustomerSchema),
    defaultValues: {
      preferredLanguage: 'en',
      clubId: clubs[0]?.id ?? '',
    },
  });

  const onSubmit = async (values: RegisterCustomerInput) => {
    try {
      const next = await registerCustomer(values);
      toast({ title: 'Account created', description: 'Necessary consent recorded.', variant: 'success' });
      navigate(roleLandingPath(next.activeRole));
    } catch (err) {
      toast({
        title: 'Registration failed',
        description: err instanceof Error ? err.message : 'Unable to register',
        variant: 'error',
      });
    }
  };

  return (
    <div className="mx-auto max-w-lg py-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Customer Onboarding & Registration</CardTitle>
          <CardDescription>
            Join your nutrition club with explicit, transparent consent controls.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reg-club">Nutrition Club</Label>
              <select
                id="reg-club"
                className="flex h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink"
                {...register('clubId')}
              >
                <option value="">Select a club...</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
              {errors.clubId ? <p className="text-xs text-semantic-error">{errors.clubId.message}</p> : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full Name</Label>
              <Input id="reg-name" {...register('fullName')} />
              {errors.fullName ? <p className="text-xs text-semantic-error">{errors.fullName.message}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email</Label>
                <Input id="reg-email" type="email" {...register('email')} />
                {errors.email ? <p className="text-xs text-semantic-error">{errors.email.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-phone">Phone</Label>
                <Input id="reg-phone" placeholder="+91-9000000000" {...register('phone')} />
                {errors.phone ? <p className="text-xs text-semantic-error">{errors.phone.message}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-password">Password</Label>
                <Input id="reg-password" type="password" {...register('password')} />
                {errors.password ? <p className="text-xs text-semantic-error">{errors.password.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-lang">Preferred Language</Label>
                <select
                  id="reg-lang"
                  className="flex h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink"
                  {...register('preferredLanguage')}
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-md border border-line bg-canvas p-3 text-xs text-ink">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-primary" {...register('acceptNecessary')} />
              <span>
                I acknowledge the <strong>DRAFT</strong> Privacy Notice and Terms & Conditions and consent to necessary
                processing of my profile, attendance, and membership records. Optional AI & coach sharing consents can be
                managed anytime in Privacy & Consent.
              </span>
            </label>
            {errors.acceptNecessary ? (
              <p className="text-xs text-semantic-error">{errors.acceptNecessary.message}</p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Complete Registration'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function MfaChallengePage() {
  const { t } = useTranslation();
  const { session, verifyMfa, signOut } = useAuth();
  const { toast } = useToast();
  const [code, setCode] = React.useState('');

  if (!session) return null;

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await verifyMfa(code)) {
      toast({ title: 'MFA Verified', description: 'Administrator session unlocked.', variant: 'success' });
    } else {
      toast({ title: 'Invalid code', description: 'Enter a valid 6-digit authenticator code.', variant: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-md py-12">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brand-tint text-brand-primary">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <CardTitle>{t('auth.mfaTitle')}</CardTitle>
          <CardDescription>{t('auth.mfaSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mfa-code">6-digit Authenticator Code</Label>
              <Input
                id="mfa-code"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
              {isDemoModeEnabled() ? (
                <p className="text-xs text-ink-muted">Demo mode accepts any 6-digit code (e.g. 123456).</p>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">
                Verify & Continue
              </Button>
              <Button type="button" variant="outline" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
