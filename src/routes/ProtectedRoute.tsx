import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/providers/AuthProvider';
import { MfaChallengePage } from '@/features/auth/MfaChallengePage';
import { Skeleton } from '@/components/ui/States';
import type { AppRole } from '@/types/domain';

export function ProtectedRoute({ allowedRoles }: { allowedRoles: Array<Exclude<AppRole, 'public'>> }) {
  const { session, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-8">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (
    (session.activeRole === 'club_admin' || session.activeRole === 'super_admin') &&
    session.user.mfaEnabled &&
    !session.mfaVerified
  ) {
    return <MfaChallengePage />;
  }

  if (!allowedRoles.includes(session.activeRole)) {
    const fallback =
      session.activeRole === 'super_admin'
        ? '/platform/overview'
        : session.activeRole === 'club_admin'
          ? '/admin/dashboard'
          : '/app/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
