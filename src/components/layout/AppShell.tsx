import * as React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Building2,
  CalendarCheck2,
  ChevronDown,
  CreditCard,
  FileText,
  Globe,
  HelpCircle,
  Home,
  Info,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Moon,
  Package,
  Plug,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Type,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { p3Service } from '@/services/p3/p3Service';
import { isDemoModeEnabled } from '@/lib/supabase';
import { cn, formatShortDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { NetworkStatusBanner } from '@/components/shared/NetworkStatusBanner';
import { CommandPalette } from '@/components/shared/CommandPalette';
import type { AppLanguage, AppRole } from '@/types/domain';

interface NavItem {
  to: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_NAV_ITEMS: Record<AppRole, NavItem[]> = {
  public: [
    { to: '/', labelKey: 'nav.home', icon: Home },
    { to: '/about', labelKey: 'nav.about', icon: Info },
    { to: '/services', labelKey: 'nav.services', icon: Sparkles },
    { to: '/stories', labelKey: 'nav.stories', icon: BookOpen },
  ],
  // V2 P11 Strict Customer Navigation: EXACTLY 3 primary items
  customer: [
    { to: '/app/dashboard', labelKey: 'nav.progress', icon: Activity },
    { to: '/app/passport', labelKey: 'nav.reports', icon: FileText },
    { to: '/app/smartserve?tab=kiosk', labelKey: 'nav.attendance', icon: CalendarCheck2 },
  ],
  coach: [
    { to: '/app/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/app/network', labelKey: 'nav.myNetwork', icon: Users },
    { to: '/app/ai-wellness', labelKey: 'nav.aiWellness', icon: Sparkles },
    { to: '/app/products', labelKey: 'nav.products', icon: Package },
    { to: '/app/stories', labelKey: 'nav.stories', icon: BookOpen },
  ],
  club_admin: [
    { to: '/admin/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/admin/management', labelKey: 'nav.management', icon: Users },
    { to: '/admin/business', labelKey: 'nav.business', icon: TrendingUp },
    { to: '/admin/community', labelKey: 'nav.community', icon: Award },
  ],
  super_admin: [
    { to: '/platform/overview', labelKey: 'nav.overview', icon: LayoutDashboard },
    { to: '/platform/clubs', labelKey: 'nav.clubs', icon: Building2 },
    { to: '/platform/billing', labelKey: 'nav.billing', icon: CreditCard },
    { to: '/platform/settings', labelKey: 'nav.platform', icon: Settings },
  ],
};

export function AppShell({ mode }: { mode: 'public' | 'authenticated' }) {
  const { t, i18n } = useTranslation();
  const { session, signOut, switchContext, setLanguage } = useAuth();
  const { theme, textScale, toggleTheme, toggleTextScale } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [fabOpen, setFabOpen] = React.useState(false);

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
    <div className="min-h-screen text-ink">
      <NetworkStatusBanner />
      {isDemoModeEnabled() ? (
        <div className="border-b border-[#CBE2D6] bg-[#E8F5EE] px-4 py-1 text-center text-[11px] font-medium text-brand-primary">
          {t('auth.demoBanner')}
        </div>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-[#DCE7E0] bg-white/95 shadow-[0_1px_8px_rgba(21,63,50,0.04)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-6">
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
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#29966C] to-[#153F32] text-white shadow-sm">
                <Leaf className="h-5 w-5" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-base font-bold tracking-tight text-ink">{t('brand.name')}</span>
                <span className="hidden text-[11px] font-medium text-ink-muted xl:inline">
                  {activeClub ? activeClub.clubName : 'SVH Nutrition Centre'}
                </span>
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1.5 lg:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150',
                        isActive
                          ? 'bg-[#153F32] text-white shadow-sm'
                          : 'text-ink-muted hover:bg-[#EAF5F0] hover:text-brand-primary',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {t(item.labelKey)}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {(activeRole === 'club_admin' || activeRole === 'super_admin') ? (
              <button
                type="button"
                aria-label="Open command palette"
                onClick={() => setPaletteOpen(true)}
                className="hidden h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-medium text-ink-muted hover:bg-brand-tint/40 hover:text-ink xl:inline-flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Quick Jump</span>
                <kbd className="rounded border border-line px-1 text-[10px]">Ctrl+K</kbd>
              </button>
            ) : null}

            <button
              type="button"
              aria-label="Toggle large text"
              title={textScale === 'large' ? 'Switch to standard text' : 'Enable large text mode'}
              onClick={toggleTextScale}
              className={cn(
                'hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-muted hover:bg-brand-tint/40 hover:text-ink sm:flex',
                textScale === 'large' && 'border-brand-secondary bg-brand-tint text-brand-primary',
              )}
            >
              <Type className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Toggle dark theme"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={toggleTheme}
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-muted hover:bg-brand-tint/40 hover:text-ink sm:flex"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Language quick selector */}
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  aria-label={t('common.language')}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-line bg-white px-2 text-xs font-semibold text-ink hover:bg-brand-tint/40 sm:gap-1.5 sm:px-3"
                >
                  <Globe className="h-3.5 w-3.5 text-ink-muted" />
                  <span className="uppercase">{i18n.language}</span>
                  <ChevronDown className="hidden h-3 w-3 text-ink-muted sm:inline" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 min-w-[150px] rounded-xl border border-line bg-surface p-1.5 shadow-elevated"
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
                      className="cursor-pointer rounded-lg px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-brand-tint/50"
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
                <Button variant="primary" size="sm" className="rounded-full px-4" asChild>
                  <Link to="/book-trial">{t('nav.bookTrial')}</Link>
                </Button>
              </div>
            ) : (
              <>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      aria-label="Notifications"
                      className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink-muted hover:bg-brand-tint/40 hover:text-ink"
                    >
                      <Bell className="h-4 w-4" />
                      {unreadCount > 0 ? (
                        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-semantic-error ring-2 ring-white" />
                      ) : null}
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="end"
                      sideOffset={6}
                      className="z-50 w-80 rounded-xl border border-line bg-surface p-2 shadow-elevated"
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
                              className={`cursor-pointer rounded-lg p-2 text-xs outline-none hover:bg-canvas ${
                                n.isRead ? 'opacity-70' : 'bg-brand-tint/40'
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
                      className="flex items-center gap-1.5 rounded-full border border-line bg-white py-1 pl-1 pr-1.5 text-left text-sm transition-colors hover:bg-brand-tint/30 sm:gap-2.5 sm:pl-1.5 sm:pr-3"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#153F32] text-xs font-semibold text-white">
                        {session.user.fullName.charAt(0).toUpperCase()}
                      </span>
                      <span className="hidden flex-col leading-tight sm:flex">
                        <span className="max-w-[120px] truncate text-xs font-semibold text-ink">
                          {session.user.fullName.split(' (')[0]}
                        </span>
                        <span className="text-[10px] capitalize text-ink-muted">
                          {session.activeRole.replace('_', ' ')}
                        </span>
                      </span>
                      <ChevronDown className="hidden h-3.5 w-3.5 text-ink-muted sm:inline" />
                    </button>
                  </DropdownMenu.Trigger>

                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="end"
                      sideOffset={6}
                      className="z-50 w-64 rounded-xl border border-line bg-surface p-1.5 shadow-elevated"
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
                              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-ink outline-none hover:bg-brand-tint/40"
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
                              className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-ink outline-none hover:bg-brand-tint/40"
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
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-brand-tint/40"
                        >
                          <User className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.profile')}
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={() => navigate('/account/privacy')}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-brand-tint/40"
                        >
                          <ShieldCheck className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.privacy')}
                        </DropdownMenu.Item>
                        {(session.activeRole === 'customer' || session.activeRole === 'coach') && (
                          <>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/smartserve?tab=wallet')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('profileMenu.membership')} &amp; Wallet
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/ai-wellness')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('nav.aiWellness')}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/products')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('nav.products')}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/stories')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('nav.stories')}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/engagement')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              Habits &amp; Rewards
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/app/integrations')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              Body Map &amp; Family
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/account/payments')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('profileMenu.payments')}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/account/challenges')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('profileMenu.challenges')}
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              onSelect={() => navigate('/account/offers')}
                              className="cursor-pointer rounded-lg px-2.5 py-1.5 pl-8 text-sm text-ink outline-none hover:bg-brand-tint/40"
                            >
                              {t('profileMenu.offers')}
                            </DropdownMenu.Item>
                          </>
                        )}
                        <DropdownMenu.Item
                          onSelect={() => navigate('/account/settings')}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-brand-tint/40"
                        >
                          <Settings className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.settings')}
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={() => navigate('/account/support')}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-ink outline-none hover:bg-brand-tint/40"
                        >
                          <HelpCircle className="h-4 w-4 text-ink-muted" />
                          {t('profileMenu.support')}
                        </DropdownMenu.Item>
                      </div>

                      <div className="border-t border-line pt-1">
                        <DropdownMenu.Item
                          onSelect={() => void handleSignOut()}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-semantic-error outline-none hover:bg-[#FFF5F5]"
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
              className="rounded-lg p-2 text-ink-muted hover:bg-canvas lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div className="border-t border-line bg-surface px-4 py-3 lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium',
                        isActive ? 'bg-[#153F32] text-white' : 'text-ink-muted hover:bg-canvas',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {t(item.labelKey)}
                  </NavLink>
                );
              })}
              <div className="mt-2 flex gap-2 border-t border-line pt-3 sm:hidden">
                <Button variant="outline" size="sm" className="flex-1" onClick={toggleTextScale}>
                  <Type className="h-3.5 w-3.5" />
                  {textScale === 'large' ? 'Standard Text' : 'Large Text'}
                </Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={toggleTheme}>
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </Button>
              </div>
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

      <main className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6">
        <Outlet />
      </main>

      {(activeRole === 'club_admin' || activeRole === 'super_admin') ? (
        <CommandPalette role={activeRole} open={paletteOpen} onOpenChange={setPaletteOpen} />
      ) : null}

      {activeRole === 'customer' ? (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2">
          {fabOpen ? (
            <div className="flex w-56 flex-col gap-1 rounded-2xl border border-line bg-surface p-2 shadow-elevated">
              {[
                { label: 'AI Wellness & Plate Scan', to: '/app/ai-wellness', icon: Sparkles },
                { label: 'Digital Wallet & Token', to: '/app/smartserve?tab=wallet', icon: Wallet },
                { label: 'Habits, Points & Polls', to: '/app/engagement', icon: Award },
                { label: 'Products Catalog', to: '/app/products', icon: Package },
                { label: 'Result Stories', to: '/app/stories', icon: BookOpen },
                { label: 'Body Map & Family', to: '/app/integrations', icon: Plug },
              ].map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setFabOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-brand-tint/50"
                  >
                    <Icon className="h-3.5 w-3.5 text-brand-secondary" />
                    {link.label}
                  </Link>
                );
              })}
            </div>
          ) : null}
          <button
            type="button"
            aria-label="Quick member actions"
            onClick={() => setFabOpen((o) => !o)}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-primary text-white shadow-elevated transition-transform hover:scale-105"
          >
            {fabOpen ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </button>
        </div>
      ) : null}
    </div>
  );
}
