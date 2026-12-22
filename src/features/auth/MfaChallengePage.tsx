import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/providers/AuthProvider';
import { isDemoModeEnabled } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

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
                Verify &amp; Continue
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
