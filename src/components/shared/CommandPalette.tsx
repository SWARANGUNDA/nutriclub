import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Activity,
  Award,
  BarChart3,
  Building2,
  CreditCard,
  LayoutDashboard,
  Megaphone,
  Plug,
  Search,
  Settings,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AppRole } from '@/types/domain';

interface PaletteAction {
  id: string;
  label: string;
  group: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Array<Exclude<AppRole, 'public'>>;
}

const PALETTE_ACTIONS: PaletteAction[] = [
  { id: 'adm-home', label: 'Daily Admin Action Centre', group: 'Operations', to: '/admin/dashboard', icon: LayoutDashboard, roles: ['club_admin'] },
  { id: 'adm-v21-inv', label: 'Empty Container Inventory & Business Overview (V2.1)', group: 'V2.1 Inventory', to: '/admin/container-inventory', icon: BarChart3, roles: ['club_admin'] },
  { id: 'adm-v2-biz', label: 'V2 Business Console (Dues, Rewards, Hierarchy, Retail, Finance)', group: 'V2 Suite', to: '/admin/v2-business', icon: Award, roles: ['club_admin'] },
  { id: 'adm-smartserve', label: 'SVH SmartServe Queue & Kiosk', group: 'Operations', to: '/admin/smartserve?tab=queue', icon: Ticket, roles: ['club_admin'] },
  { id: 'adm-passport', label: 'Digital Wellness Passport & Exports', group: 'Wellness', to: '/admin/passport', icon: Activity, roles: ['club_admin'] },
  { id: 'adm-inv-bi', label: 'Inventory, Recipes, Cash & Break-Even BI', group: 'Finance', to: '/admin/inventory-finance', icon: BarChart3, roles: ['club_admin'] },
  { id: 'adm-mgmt', label: 'Club Operations Management', group: 'Operations', to: '/admin/management', icon: Users, roles: ['club_admin'] },
  { id: 'adm-biz', label: 'Confidential Club Business Ledger', group: 'Finance', to: '/admin/business', icon: TrendingUp, roles: ['club_admin'] },
  { id: 'adm-eng', label: 'Engagement, Polls & Events Hub', group: 'Growth', to: '/admin/engagement', icon: Award, roles: ['club_admin'] },
  { id: 'adm-mkt', label: 'WhatsApp Templates & Marketing Studio', group: 'Growth', to: '/admin/marketing', icon: Megaphone, roles: ['club_admin'] },
  { id: 'adm-comm', label: 'Community, Offers & Leads', group: 'Growth', to: '/admin/community', icon: Award, roles: ['club_admin'] },
  { id: 'adm-saas', label: 'White-Label, Branches & SaaS Config', group: 'SaaS', to: '/admin/commercial-saas', icon: Building2, roles: ['club_admin'] },
  { id: 'adm-int', label: 'Smart Scale, Food DB & Integration Adapters', group: 'Integrations', to: '/admin/integrations', icon: Plug, roles: ['club_admin'] },
  { id: 'sup-ov', label: 'Platform Overview', group: 'Platform', to: '/platform/overview', icon: LayoutDashboard, roles: ['super_admin'] },
  { id: 'sup-cl', label: 'Clubs & Tenants', group: 'Platform', to: '/platform/clubs', icon: Building2, roles: ['super_admin'] },
  { id: 'sup-bi', label: 'Platform Billing & Subscriptions', group: 'Platform', to: '/platform/billing', icon: CreditCard, roles: ['super_admin'] },
  { id: 'sup-sa', label: 'White-Label, Flags & Monitoring', group: 'Platform', to: '/platform/commercial-saas', icon: Settings, roles: ['super_admin'] },
];

export function CommandPalette({
  role,
  open,
  onOpenChange,
}: {
  role: Exclude<AppRole, 'public'>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const actions = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return PALETTE_ACTIONS.filter(
      (a) =>
        a.roles.includes(role) &&
        (!q || a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)),
    );
  }, [query, role]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-[18%] z-50 w-[92vw] max-w-lg -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-elevated focus:outline-none">
          <Dialog.Title className="sr-only">Admin Command Palette</Dialog.Title>
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Search className="h-4 w-4 text-ink-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to any club screen, ledger, or tool..."
              className="w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
            />
            <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">ESC</kbd>
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {actions.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">No matching screens.</p>
            ) : (
              actions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => {
                      navigate(action.to);
                      setQuery('');
                      onOpenChange(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-brand-tint/60"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-brand-secondary" />
                      {action.label}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-ink-subtle">{action.group}</span>
                  </button>
                );
              })
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
