import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/providers/AuthProvider';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { LoginPage, RegisterPage } from '@/features/auth/AuthPages';
import { PrivacyConsentPage, ProfilePage, SupportPage } from '@/features/compliance/CompliancePages';
import {
  SuperAdminBillingPage,
  SuperAdminClubsPage,
  SuperAdminOverviewPage,
  SuperAdminPlatformPage,
} from '@/features/saas/SuperAdminPages';
import { CustomerDashboard } from '@/features/dashboard/CustomerDashboard';
import { ClubAdminDashboard } from '@/features/dashboard/ClubAdminDashboard';
import { ProductsPage } from '@/features/products/ProductsPage';
import { CoachNetworkPage } from '@/features/coaches/CoachNetworkPage';
import { ClubManagementPage } from '@/features/management/ClubManagementPage';
import { ClubBusinessPage } from '@/features/business/ClubBusinessPage';
import { AiWellnessPage } from '@/features/ai-wellness/AiWellnessPage';
import { AboutPage, BookTrialPage, PublicHomePage, ServicesPage } from '@/features/public/PublicPages';
import { ResultStoriesPage } from '@/features/result-stories/ResultStoriesPage';
import { AdminCommunityPage } from '@/features/community/AdminCommunityPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Public Routes */}
                <Route element={<AppShell mode="public" />}>
                  <Route path="/" element={<PublicHomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/services" element={<ServicesPage />} />
                  <Route path="/stories" element={<ResultStoriesPage />} />
                  <Route path="/book-trial" element={<BookTrialPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>

                {/* Shared Authenticated Account & Compliance Routes */}
                <Route element={<ProtectedRoute allowedRoles={['customer', 'coach', 'club_admin', 'super_admin']} />}>
                  <Route element={<AppShell mode="authenticated" />}>
                    <Route path="/account/profile" element={<ProfilePage />} />
                    <Route path="/account/privacy" element={<PrivacyConsentPage />} />
                    <Route path="/account/support" element={<SupportPage />} />
                  </Route>
                </Route>

                {/* Customer & Coach Routes */}
                <Route element={<ProtectedRoute allowedRoles={['customer', 'coach']} />}>
                  <Route element={<AppShell mode="authenticated" />}>
                    <Route path="/app/dashboard" element={<CustomerDashboard />} />
                    <Route path="/app/ai-wellness" element={<AiWellnessPage />} />
                    <Route path="/app/products" element={<ProductsPage />} />
                    <Route path="/app/stories" element={<ResultStoriesPage />} />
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
                  </Route>
                </Route>

                {/* Super Admin Routes */}
                <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
                  <Route element={<AppShell mode="authenticated" />}>
                    <Route path="/platform/overview" element={<SuperAdminOverviewPage />} />
                    <Route path="/platform/clubs" element={<SuperAdminClubsPage />} />
                    <Route path="/platform/billing" element={<SuperAdminBillingPage />} />
                    <Route path="/platform/settings" element={<SuperAdminPlatformPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
