import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/providers/AuthProvider';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { LoginPage, RegisterPage } from '@/features/auth/AuthPages';
import { PrivacyConsentPage, ProfilePage, SupportPage } from '@/features/compliance/CompliancePages';
import { PublicLandingShell, SuperAdminShell } from '@/features/p0-shells/RoleHomePages';
import { CustomerDashboard } from '@/features/dashboard/CustomerDashboard';
import { ClubAdminDashboard } from '@/features/dashboard/ClubAdminDashboard';
import { ProductsPage } from '@/features/products/ProductsPage';
import { CoachNetworkPage } from '@/features/coaches/CoachNetworkPage';
import { ClubManagementPage } from '@/features/management/ClubManagementPage';
import { ClubBusinessPage } from '@/features/business/ClubBusinessPage';
import { AiWellnessPage } from '@/features/ai-wellness/AiWellnessPage';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function StagePlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Scheduled for {phase} implementation per roadmap.</CardDescription>
      </CardHeader>
    </Card>
  );
}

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
                  <Route path="/" element={<PublicLandingShell />} />
                  <Route path="/about" element={<StagePlaceholder title="About SVH Nutrition Centre" phase="Stage 4 (P3)" />} />
                  <Route path="/services" element={<StagePlaceholder title="Our Nutrition Services" phase="Stage 4 (P3)" />} />
                  <Route path="/stories" element={<StagePlaceholder title="Published Result Stories" phase="Stage 4 (P3)" />} />
                  <Route path="/book-trial" element={<StagePlaceholder title="Book a 4-Day Trial" phase="Stage 4 (P3)" />} />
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
                    <Route path="/app/stories" element={<StagePlaceholder title="Result Stories" phase="Stage 4 (P3)" />} />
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
                    <Route path="/admin/community" element={<StagePlaceholder title="Offers, Challenges, Leads & Stories" phase="Stage 4 (P3)" />} />
                  </Route>
                </Route>

                {/* Super Admin Routes */}
                <Route element={<ProtectedRoute allowedRoles={['super_admin']} />}>
                  <Route element={<AppShell mode="authenticated" />}>
                    <Route path="/platform/overview" element={<SuperAdminShell />} />
                    <Route path="/platform/clubs" element={<StagePlaceholder title="Club Onboarding & Subscriptions" phase="Stage 5 (P4)" />} />
                    <Route path="/platform/billing" element={<StagePlaceholder title="SaaS Billing & Manual UPI Verification" phase="Stage 5 (P4)" />} />
                    <Route path="/platform/settings" element={<StagePlaceholder title="Platform Governance & Support" phase="Stage 5 (P4)" />} />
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
