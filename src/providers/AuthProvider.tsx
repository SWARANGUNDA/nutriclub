import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { setSafeUiPreference } from '@/lib/storage';
import { getSupabaseClient } from '@/lib/supabase';
import { p0Service } from '@/services/p0/p0Service';
import type { AppLanguage, AppRole, SessionState, UserProfile } from '@/types/domain';
import type { ProfileUpdateInput, RegisterCustomerInput } from '@/schemas/p0';

interface AuthContextValue {
  session: SessionState | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<SessionState>;
  signInDemo: (userId: string) => Promise<SessionState>;
  registerCustomer: (input: RegisterCustomerInput) => Promise<SessionState>;
  signOut: () => Promise<void>;
  switchContext: (clubId: string | null, role: Exclude<AppRole, 'public'>) => void;
  verifyMfa: (code: string) => Promise<boolean>;
  updateProfile: (input: ProfileUpdateInput) => Promise<UserProfile>;
  setLanguage: (lang: AppLanguage) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [session, setSession] = React.useState<SessionState | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const syncLanguage = React.useCallback(
    (lang: AppLanguage) => {
      void i18n.changeLanguage(lang);
      setSafeUiPreference('svh360_lang', lang);
    },
    [i18n],
  );

  React.useEffect(() => {
    let mounted = true;
    void p0Service
      .restoreSession()
      .then((restored) => {
        if (!mounted) return;
        setSession(restored);
        if (restored?.user.preferredLanguage) {
          syncLanguage(restored.user.preferredLanguage);
        }
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [syncLanguage]);

  // Listen to live Supabase Auth session changes (expiration, remote sign-out, token refresh)
  React.useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSession(null);
      } else if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void p0Service.restoreSession().then((refreshed) => {
          if (refreshed) setSession(refreshed);
        });
      }
    });
    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = React.useCallback(
    async (email: string, password: string) => {
      const next = await p0Service.signInWithPassword(email, password);
      setSession(next);
      syncLanguage(next.user.preferredLanguage);
      return next;
    },
    [syncLanguage],
  );

  const signInDemo = React.useCallback(
    async (userId: string) => {
      const next = await p0Service.signInDemoUser(userId);
      setSession(next);
      syncLanguage(next.user.preferredLanguage);
      return next;
    },
    [syncLanguage],
  );

  const registerCustomer = React.useCallback(
    async (input: RegisterCustomerInput) => {
      const next = await p0Service.registerCustomer(input);
      setSession(next);
      syncLanguage(next.user.preferredLanguage);
      return next;
    },
    [syncLanguage],
  );

  const signOut = React.useCallback(async () => {
    await p0Service.signOut();
    setSession(null);
  }, []);

  const switchContext = React.useCallback(
    (clubId: string | null, role: Exclude<AppRole, 'public'>) => {
      setSession((prev) => {
        if (!prev) return prev;
        const verified = p0Service.assertContextAccess(prev, clubId, role);
        const requiresMfa =
          prev.user.mfaEnabled &&
          (verified.activeRole === 'club_admin' || verified.activeRole === 'super_admin');
        return {
          ...prev,
          activeClubId: verified.activeClubId,
          activeRole: verified.activeRole,
          mfaVerified: requiresMfa ? prev.mfaVerified : true,
        };
      });
    },
    [],
  );

  const verifyMfa = React.useCallback(async (code: string): Promise<boolean> => {
    const ok = await p0Service.verifyMfaChallenge(code);
    if (ok) {
      setSession((prev) => (prev ? { ...prev, mfaVerified: true } : prev));
    }
    return ok;
  }, []);

  const updateProfile = React.useCallback(
    async (input: ProfileUpdateInput) => {
      if (!session) throw new Error('Not authenticated');
      const updated = await p0Service.updateProfile(session.user.id, input);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              user: { ...prev.user, ...updated, email: prev.user.email },
            }
          : prev,
      );
      syncLanguage(input.preferredLanguage);
      return updated;
    },
    [session, syncLanguage],
  );

  const setLanguage = React.useCallback(
    (lang: AppLanguage) => {
      syncLanguage(lang);
      setSession((prev) =>
        prev ? { ...prev, user: { ...prev.user, preferredLanguage: lang } } : prev,
      );
    },
    [syncLanguage],
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        isLoading,
        signIn,
        signInDemo,
        registerCustomer,
        signOut,
        switchContext,
        verifyMfa,
        updateProfile,
        setLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
