import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/providers/AuthProvider';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { isDemoModeEnabled, isSupabaseConfigured } from '@/lib/supabase';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { Skeleton } from '@/components/ui/States';

const PublicHomePage = React.lazy(() =>
  import('@/features/public/PublicPages').then((m) => ({ default: m.PublicHomePage })),
);
const AboutPage = React.lazy(() =>
  import('@/features/public/PublicPages').then((m) => ({ default: m.AboutPage })),
);
const ServicesPage = React.lazy(() =>
  import('@/features/public/PublicPages').then((m) => ({ default: m.ServicesPage })),
);
const BookTrialPage = React.lazy(() =>
  import('@/features/public/PublicPages').then((m) => ({ default: m.BookTrialPage })),
);
const LoginPage = React.lazy(() =>
  import('@/features/auth/AuthPages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = React.lazy(() =>
  import('@/features/auth/AuthPages').then((m) => ({ default: m.RegisterPage })),
);
const ProfilePage = React.lazy(() =>
  import('@/features/compliance/CompliancePages').then((m) => ({ default: m.ProfilePage })),
);
const PrivacyConsentPage = React.lazy(() =>
  import('@/features/compliance/CompliancePages').then((m) => ({ default: m.PrivacyConsentPage })),
);
const SupportPage = React.lazy(() =>
  import('@/features/compliance/CompliancePages').then((m) => ({ default: m.SupportPage })),
);
const CustomerDashboard = React.lazy(() =>
  import('@/features/dashboard/CustomerDashboard').then((m) => ({ default: m.CustomerDashboard })),
);
const ClubAdminDashboard = React.lazy(() =>
  import('@/features/dashboard/ClubAdminDashboard').then((m) => ({ default: m.ClubAdminDashboard })),
);
const ProductsPage = React.lazy(() =>
  import('@/features/products/ProductsPage').then((m) => ({ default: m.ProductsPage })),
);
const CoachNetworkPage = React.lazy(() =>
  import('@/features/coaches/CoachNetworkPage').then((m) => ({ default: m.CoachNetworkPage })),
);
const ClubManagementPage = React.lazy(() =>
  import('@/features/management/ClubManagementPage').then((m) => ({ default: m.ClubManagementPage })),
);
const ClubBusinessPage = React.lazy(() =>
  import('@/features/business/ClubBusinessPage').then((m) => ({ default: m.ClubBusinessPage })),
);
const AiWellnessPage = React.lazy(() =>
  import('@/features/ai-wellness/AiWellnessPage').then((m) => ({ default: m.AiWellnessPage })),
);
const ResultStoriesPage = React.lazy(() =>
  import('@/features/result-stories/ResultStoriesPage').then((m) => ({ default: m.ResultStoriesPage })),
);
const AdminCommunityPage = React.lazy(() =>
  import('@/features/community/AdminCommunityPage').then((m) => ({ default: m.AdminCommunityPage })),
);
const SuperAdminOverviewPage = React.lazy(() =>
  import('@/features/saas/SuperAdminPages').then((m) => ({ default: m.SuperAdminOverviewPage })),
);
const SuperAdminClubsPage = React.lazy(() =>
  import('@/features/saas/SuperAdminPages').then((m) => ({ default: m.SuperAdminClubsPage })),
);
const SuperAdminBillingPage = React.lazy(() =>
  import('@/features/saas/SuperAdminPages').then((m) => ({ default: m.SuperAdminBillingPage })),
);
const SuperAdminPlatformPage = React.lazy(() =>
  import('@/features/saas/SuperAdminPages').then((m) => ({ default: m.SuperAdminPlatformPage })),
);
const ClubOnboardingPage = React.lazy(() =>
  import('@/features/saas/ClubOnboardingPage').then((m) => ({ default: m.ClubOnboardingPage })),
);
const MyChallengesPage = React.lazy(() =>
  import('@/features/account/AccountSubPages').then((m) => ({ default: m.MyChallengesPage })),
);
const MyOffersPage = React.lazy(() =>
  import('@/features/account/AccountSubPages').then((m) => ({ default: m.MyOffersPage })),
);
const MyPaymentsPage = React.lazy(() =>
  import('@/features/account/AccountSubPages').then((m) => ({ default: m.MyPaymentsPage })),
);
const AccountSettingsPage = React.lazy(() =>
  import('@/features/account/AccountSubPages').then((m) => ({ default: m.AccountSettingsPage })),
);
const SmartServePage = React.lazy(() =>
  import('@/features/smartserve/SmartServePage').then((m) => ({ default: m.SmartServePage })),
);
const WellnessPassportPage = React.lazy(() =>
  import('@/features/passport/WellnessPassportPage').then((m) => ({ default: m.WellnessPassportPage })),
);
const InventoryFinancialsPage = React.lazy(() =>
  import('@/features/intelligence/InventoryFinancialsPage').then((m) => ({ default: m.InventoryFinancialsPage })),
);
const EngagementHubPage = React.lazy(() =>
  import('@/features/engagement/EngagementHubPage').then((m) => ({ default: m.EngagementHubPage })),
);
const MarketingStudioPage = React.lazy(() =>
  import('@/features/marketing/MarketingStudioPage').then((m) => ({ default: m.MarketingStudioPage })),
);
const CommercialSaasPage = React.lazy(() =>
  import('@/features/saas/CommercialSaasPage').then((m) => ({ default: m.CommercialSaasPage })),
);
const IntegrationsHubPage = React.lazy(() =>
  import('@/features/integrations/IntegrationsHubPage').then((m) => ({ default: m.IntegrationsHubPage })),
);
const V2BusinessHubPage = React.lazy(() =>
  import('@/features/v2/V2BusinessHubPage').then((m) => ({ default: m.V2BusinessHubPage })),
);
const ContainerInventoryHubPage = React.lazy(() =>
  import('@/features/v21/ContainerInventoryHubPage').then((m) => ({ default: m.ContainerInventoryHubPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function RouteFallback() {
  return (
    <div className="space-y-4 py-4">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export function App() {
  const backendMisconfigured = !isSupabaseConfigured() && !isDemoModeEnabled();

  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <ErrorBoundary>
              {backendMisconfigured ? (
                <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
                  <div className="w-full max-w-lg rounded-2xl border border-[#F5C2C7] bg-surface p-6 text-center shadow-card">
                    <h1 className="text-xl font-semibold text-ink">Production Backend Not Configured</h1>
                    <p className="mt-2 text-sm text-ink-muted">
                      SVH 360 is running in production mode without valid Supabase credentials. Synthetic demo
                      fallback is strictly disabled to protect data integrity.
                    </p>
                    <p className="mt-3 rounded-lg bg-canvas px-3 py-2 font-mono text-xs text-ink">
                      Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your deployment environment.
                    </p>
                  </div>
                </div>
              ) : (
                <AuthProvider>
                  <BrowserRouter>
                    <React.Suspense fallback={<RouteFallback />}>
                      <Routes>
                  {/* Public Routes */}
                  <Route element={<AppShell mode="public" />}>
                    <Route path="/" element={<PublicHomePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/services" element={<ServicesPage />} />
                    <Route path="/stories" element={<ResultStoriesPage />} />
                    <Route path="/book-trial" element={<BookTrialPage />} />
                    <Route path="/onboard-club" element={<ClubOnboardingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                  </Route>

                  {/* Shared Authenticated Account & Compliance Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['customer', 'coach', 'club_admin', 'super_admin']} />}>
                    <Route element={<AppShell mode="authenticated" />}>
                      <Route path="/account/profile" element={<ProfilePage />} />
                      <Route path="/account/privacy" element={<PrivacyConsentPage />} />
                      <Route path="/account/support" element={<SupportPage />} />
                      <Route path="/account/challenges" element={<MyChallengesPage />} />
                      <Route path="/account/offers" element={<MyOffersPage />} />
                      <Route path="/account/payments" element={<MyPaymentsPage />} />
                      <Route path="/account/settings" element={<AccountSettingsPage />} />
                    </Route>
                  </Route>

                  {/* Customer & Coach Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['customer', 'coach']} />}>
                    <Route element={<AppShell mode="authenticated" />}>
                      <Route path="/app/dashboard" element={<CustomerDashboard />} />
                      <Route path="/app/ai-wellness" element={<AiWellnessPage />} />
                      <Route path="/app/products" element={<ProductsPage />} />
                      <Route path="/app/stories" element={<ResultStoriesPage />} />
                      <Route path="/app/smartserve" element={<SmartServePage />} />
                      <Route path="/app/passport" element={<WellnessPassportPage />} />
                      <Route path="/app/engagement" element={<EngagementHubPage />} />
                      <Route path="/app/integrations" element={<IntegrationsHubPage />} />
                    </Route>
                  </Route>

                  {/* Coach-only Route */}
                  <Route element={<ProtectedRoute allowedRoles={['coach']} />}>
                    <Route element={<AppShell mode="authenticated" />}>
                      <Route path="/app/network" element={<CoachNetworkPage />} />
                    </Route>
                  </Route>

                  {/* Club Admin Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['club_admin']} />}>
                    <Route element={<AppShell mode="authenticated" />}>
                      <Route path="/admin/dashboard" element={<ClubAdminDashboard />} />
                      <Route path="/admin/management" element={<ClubManagementPage />} />
                      <Route path="/admin/business" element={<ClubBusinessPage />} />
                      <Route path="/admin/community" element={<AdminCommunityPage />} />
                      <Route path="/admin/smartserve" element={<SmartServePage />} />
                      <Route path="/admin/passport" element={<WellnessPassportPage />} />
                      <Route path="/admin/inventory-finance" element={<InventoryFinancialsPage />} />
                      <Route path="/admin/engagement" element={<EngagementHubPage />} />
                      <Route path="/admin/marketing" element={<MarketingStudioPage />} />
                      <Route path="/admin/commercial-saas" element={<CommercialSaasPage />} />
                      <Route path="/admin/integrations" element={<IntegrationsHubPage />} />
                      <Route path="/admin/v2-business" element={<V2BusinessHubPage />} />
                      <Route path="/admin/container-inventory" element={<ContainerInventoryHubPage />} />
                    </Route>
                  </Route>

                  {/* Super Admin Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
                    <Route element={<AppShell mode="authenticated" />}>
                      <Route path="/platform/overview" element={<SuperAdminOverviewPage />} />
                      <Route path="/platform/clubs" element={<SuperAdminClubsPage />} />
                      <Route path="/platform/billing" element={<SuperAdminBillingPage />} />
                      <Route path="/platform/settings" element={<SuperAdminPlatformPage />} />
                      <Route path="/platform/commercial-saas" element={<CommercialSaasPage />} />
                    </Route>
                  </Route>

                      <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </React.Suspense>
                  </BrowserRouter>
                </AuthProvider>
              )}
            </ErrorBoundary>
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
