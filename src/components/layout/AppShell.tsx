import * as React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import {
  Bell,
  ChevronDown,
  Globe,
  HelpCircle,
  LogOut,
  Menu,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { p3Service } from '@/services/p3/p3Service';
import { isDemoModeEnabled } from '@/lib/supabase';
import { cn, formatShortDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { AppLanguage, AppRole } from '@/types/domain';

interface NavItem {
  to: string;
  labelKey: string;
}

const ROLE_NAV_ITEMS: Record<AppRole, NavItem[]> = {
  public: [
    { to: '/', labelKey: 'nav.home' },
    { to: '/about', labelKey: 'nav.about' },
    { to: '/services', labelKey: 'nav.services' },
    { to: '/stories', labelKey: 'nav.stories' },
  ],
  customer: [
    { to: '/app/dashboard', labelKey: 'nav.dashboard' },
    { to: '/app/ai-wellness', labelKey: 'nav.aiWellness' },
    { to: '/app/products', labelKey: 'nav.products' },
    { to: '/app/stories', labelKey: 'nav.stories' },
  ],
  coach: [
    { to: '/app/dashboard', labelKey: 'nav.dashboard' },
    { to: '/app/network', labelKey: 'nav.myNetwork' },
    { to: '/app/ai-wellness', labelKey: 'nav.aiWellness' },
    { to: '/app/products', labelKey: 'nav.products' },
    { to: '/app/stories', labelKey: 'nav.stories' },
  ],
  club_admin: [
    { to: '/admin/dashboard', labelKey: 'nav.dashboard' },
    { to: '/admin/management', labelKey: 'nav.management' },
    { to: '/admin/business', labelKey: 'nav.business' },
    { to: '/admin/community', labelKey: 'nav.community' },
  ],
  super_admin: [
    { to: '/platform/overview', labelKey: 'nav.overview' },
    { to: '/platform/clubs', labelKey: 'nav.clubs' },
    { to: '/platform/billing', labelKey: 'nav.billing' },
    { to: '/platform/settings', labelKey: 'nav.platform' },
  ],
};

export function AppShell({ mode }: { mode: 'public' | 'authenticated' }) {
  const { t, i18n } = useTranslation();
  const { session, signOut, switchContext, setLanguage } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const notificationsQuery = useQuery({
    queryKey: ['in-app-notifications', session?.user.id],
    queryFn: () => p3Service.listNotifications(session!.user.id),
    enabled: Boolean(session?.user.id && mode === 'authenticated'),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => p3Service.markNotificationRead(session!.user.id, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['in-app-notifications', session?.user.id] });
    },
  });

  const unreadCount = (notificationsQuery.data ?? []).filter((n) => !n.isRead).length;

  const activeRole: AppRole = mode === 'public' || !session ? 'public' : session.activeRole;
  const navItems = ROLE_NAV_ITEMS[activeRole];
  const activeClub = session?.memberships.find((m) => m.clubId === session.activeClubId);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const handleLanguageSwitch = (lang: AppLanguage) => {
    setLanguage(lang);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {isDemoModeEnabled() ? (
        <div className="border-b border-[#D5E7DE] bg-brand-tint px-4 py-1.5 text-center text-xs font-medium text-brand-primary">
          {t('auth.demoBanner')}
        </div>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to={
                activeRole === 'public'
                  ? '/'
                  : activeRole === 'super_admin'
                    ? '/platform/overview'
                    : activeRole === 'club_admin'
                      ? '/admin/dashboard'
                      : '/app/dashboard'
              }
              className="flex items-center gap-2.5 focus-visible:outline-none"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#153F32] to-[#29966C] text-xs font-bold text-white shadow-sm">
                360
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold tracking-tight text-ink">{t('brand.name')}</span>
                <span className="hidden text-[11px] text-ink-muted sm:inline">
                  {activeClub ? activeClub.clubName : 'SVH Nutrition Centre'}
                </span>
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-tint text-brand-primary'
                        : 'text-ink-muted hover:bg-canvas hover:text-ink',
                    )
                  }
                >
                  {t(item.labelKey)}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Language quick selector */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <Button variant="ghost" size="sm" aria-label={t('common.language')} className="gap-1.5">
                  <Globe className="h-4 w-4 text-ink-muted" />
                  <span className="text-xs uppercase">{i18n.language}</span>
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[140px] rounded-md border border-line bg-surface p-1 shadow-md"
                >
                  {(
                    [
                      { code: 'en', label: 'English' },
                      { code: 'te', label: 'తెలుగు (Telugu)' },
                      { code: 'hi', label: 'हिन्दी (Hindi)' },
                    ] as const
                  ).map((lang) => (
                    <DropdownMenu.Item
                      key={lang.code}
                      onSelect={() => handleLanguageSwitch(lang.code)}
                      className="cursor-pointer rounded px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-canvas"
                    >
                      {lang.label}
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {mode === 'public' || !session ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">{t('nav.login')}</Link>
                </Button>
                <Button variant="primary" size="sm" asChild>
                  <Link to="/book-trial">{t('nav.bookTrial')}</Link>
                </Button>
              </div>
            ) : (
              <>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
                      <Bell className="h-4 w-4 text-ink-muted" />
                      {unreadCount > 0 ? (
                        <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-secondary px-1 text-[10px] font-semibold text-white">
                          {unreadCount}
                        </span>
                      ) : null}
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="end"
                      sideOffset={6}
                      className="z-50 w-80 rounded-lg border border-line bg-surface p-2 shadow-lg"
                    >
                      <div className="flex items-center justify-between border-b border-line px-2 py-1.5">
                        <span className="text-xs font-semibold text-ink">In-App Notifications</span>
                        <span className="text-[11px] text-ink-muted">{unreadCount} unread</span>
                      </div>
                      <div className="max-h-64 space-y-1 overflow-y-auto py-1.5">
                        {(notificationsQuery.data ?? []).length === 0 ? (
                          <p className="px-2 py-3 text-center text-xs text-ink-muted">No notifications</p>
                        ) : (
                          (notificationsQuery.data ?? []).map((n) => (
                            <DropdownMenu.Item
                              key={n.id}
                              onSelect={() => markReadMutation.mutate(n.id)}
                              className={`cursor-pointer rounded p-2 text-xs outline-none hover:bg-canvas ${
                                n.isRead ? 'opacity-70' : 'bg-brand-tint/30'
                              }`}
                            >
                              <div className="flex items-center justify-between font-medium text-ink">
                                <span>{n.title}</span>
                                <span className="text-[10px] text-ink-subtle">{formatShortDate(n.createdAt)}</span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-ink-muted">{n.body}</p>
                            </DropdownMenu.Item>
                          ))
                        )}
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5 text-left text-sm hover:bg-canvas"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary text-xs font-medium text-white">
                        {session.user.fullName.charAt(0).toUpperCase()}
                      </span>
                      <span className="hidden max-w-[120px] truncate text-xs font-medium sm:inline">
                        {session.user.fullName}
                      </span>
                      <Badge variant="default" className="hidden text-[10px] capitalize sm:inline-flex">
                        {session.activeRole.replace('_', ' ')}
                      </Badge>
                      <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
                    </button>
                  </DropdownMenu.Trigger>

                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="end"
                      sideOffset={6}
                      className="z-50 w-64 rounded-lg border border-line bg-surface p-1.5 shadow-lg"
                    >
                      <div className="border-b border-line px-2.5 py-2">
                        <p className="truncate text-sm font-semibold text-ink">{session.user.fullName}</p>
                        <p className="truncate text-xs text-ink-muted">{session.user.email}</p>
                      </div>

                      {session.memberships.length > 1 || session.user.isSuperAdmin ? (
                        <div className="border-b border-line py-1.5">
                          <p className="px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                            Switch Workspace Role
                          </p>
                          {session.memberships.map((m) => (
                            <DropdownMenu.Item
                              key={m.id}
                              onSelect={() => {
                                switchContext(m.clubId, m.role);
                                navigate(m.role === 'club_admin' ? '/admin/dashboard' : '/app/dashboard');
                              }}
                              className="flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs text-ink outline-none hover:bg-canvas"
                            >
                              <span className="truncate">{m.clubName}</span>
                              <Badge variant="outline" className="ml-2 capitalize">
                                {m.role.replace('_', ' ')}
                              </Badge>
                            </DropdownMenu.Item>
                          ))}
                          {session.user.isSuperAdmin ? (
                            <DropdownMenu.Item
                              onSelect={() => {
                                switchContext(null, 'super_admin');
                                navigate('/platform/overview');
                              }}
                              className="flex cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs text-ink outline-none hover:bg-canvas"
                            >
                              <span>Platform Console</span>
                              <Badge variant="info">Super Admin</Badge>
                            </DropdownMenu.Item>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="py-1">
                        <DropdownMenu.Item
                          onSelect={() => navigate('/account/profile')}
                          className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-canvas"
                        >
                          <User className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.profile')}
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={() => navigate('/account/privacy')}
                          className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-canvas"
                        >
                          <ShieldCheck className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.privacy')}
                        </DropdownMenu.Item>
                        {(session.activeRole === 'customer' || session.activeRole === 'coach') && (
                          <>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/dashboard#attendance')}
                              className="cursor-pointer rounded px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-canvas"
                            >
                              {t('profileMenu.membership')}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/account/profile#payments')}
                              className="cursor-pointer rounded px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-canvas"
                            >
                              {t('profileMenu.payments')}
                            </DropdownMenu.Item>
                          </>
                        )}
                        <DropdownMenu.Item
                          onSelect={() => navigate('/account/support')}
                          className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-canvas"
                        >
                          <HelpCircle className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.support')}
                        </DropdownMenu.Item>
                      </div>

                      <div className="border-t border-line pt-1">
                        <DropdownMenu.Item
                          onSelect={() => void handleSignOut()}
                          className="flex cursor-pointer items-center gap-2 rounded px-2.5 py-1.5 text-sm text-semantic-error outline-none hover:bg-[#FFF5F5]"
                        >
                          <LogOut className="h-4 w-4" />
                          {t('profileMenu.signOut')}
                        </DropdownMenu.Item>
                      </div>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </>
            )}

            <button
              type="button"
              aria-label="Toggle mobile menu"
              onClick={() => setMobileOpen((o) => !o)}
              className="rounded-md p-2 text-ink-muted hover:bg-canvas md:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="border-t border-line bg-surface px-4 py-3 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-3 py-2 text-sm font-medium',
                      isActive ? 'bg-brand-tint text-brand-primary' : 'text-ink-muted hover:bg-canvas',
                    )
                  }
                >
                  {t(item.labelKey)}
                </NavLink>
              ))}
              {mode === 'public' || !session ? (
                <div className="mt-2 flex gap-2 border-t border-line pt-3">
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      {t('nav.login')}
                    </Link>
                  </Button>
                  <Button variant="primary" size="sm" className="flex-1" asChild>
                    <Link to="/book-trial" onClick={() => setMobileOpen(false)}>
                      {t('nav.bookTrial')}
                    </Link>
                  </Button>
                </div>
              ) : null}
            </nav>
          </div>
        ) : null}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
