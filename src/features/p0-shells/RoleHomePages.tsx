import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Users, Building2, ArrowRight } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { AdminComplianceConsole } from '@/features/compliance/CompliancePages';

export function PublicLandingShell() {
  return (
    <div className="space-y-10 py-4">
      <section className="rounded-lg border border-line bg-surface p-8 sm:p-12">
        <Badge variant="default" className="mb-4">
          SVH Nutrition Centre • India
        </Badge>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Daily nutrition club operations, wellness tracking & multilingual guidance — unified in SVH 360.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Track morning shake & Afresh attendance, compare body composition progress over time, and explore verified
          wellness support in English, Telugu, and Hindi.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/book-trial">
              Book a 4-Day Trial
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link to="/login">Member & Club Login</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>4-Day Club Trial</CardTitle>
            <CardDescription>Configurable club intro plan with Day-1 and Day-4 body analysis.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Includes Formula 1 shake & Afresh servings, initial check-up, and Day-4 progress review.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Privacy-First Wellness</CardTitle>
            <CardDescription>Granular consent and strict multi-club isolation.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Your body composition records remain private to you and your consented club coach.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Multilingual Guidance</CardTitle>
            <CardDescription>English, Telugu & Hindi support.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Clear wellness explanations built on verified nutrition data without medical guesswork.
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

export function CustomerDashboardShell() {
  const { session } = useAuth();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Welcome, {session.user.fullName}
          </h1>
          <p className="text-sm text-ink-muted">
            Strict 3-section member dashboard: Progress, Attendance & Body Analysis History.
          </p>
        </div>
        <Badge variant="success">P0 Verified Session</Badge>
      </div>

      {/* Promotional Carousel Slot (Populated in Stage 4 / P3) */}
      <Card className="border-dashed bg-brand-tint/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-brand-secondary" />
            Club Offers & Challenges Carousel
          </CardTitle>
          <CardDescription>
            Active club offers and wellness challenges appear here (P3 Growth & Community).
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Strict 3 Primary Functional Sections */}
      <div className="grid gap-6">
        <Card id="progress">
          <CardHeader>
            <CardTitle>1. Progress Tracking</CardTitle>
            <CardDescription>
              Weight, BMI, Body Fat, Visceral Fat, Subcutaneous Fat, BMR, Metabolic Age & Skeletal Muscle trends (P1).
            </CardDescription>
          </CardHeader>
        </Card>

        <Card id="attendance">
          <CardHeader>
            <CardTitle>2. Attendance & Serving Balance</CardTitle>
            <CardDescription>
              Current membership validity, Formula 1 & Afresh remaining servings, and check-in calendar (P1).
            </CardDescription>
          </CardHeader>
        </Card>

        <Card id="reports">
          <CardHeader>
            <CardTitle>3. Body Analysis Report History</CardTitle>
            <CardDescription>
              Historical reports, side-by-side comparison, and multilingual AI explanation actions (P1 & P2).
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

export function ClubAdminShell() {
  const { session } = useAuth();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Club Administration</h1>
          <p className="text-sm text-ink-muted">
            Tenant-isolated governance, compliance, and club operations workspace.
          </p>
        </div>
        <Badge variant="success" className="gap-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          MFA & RLS Active
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-brand-primary" />
              Operations (P1)
            </CardTitle>
            <CardDescription>Customers, coaches, memberships, QR attendance & body reports.</CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-brand-primary" />
              Confidential Business (P1)
            </CardTitle>
            <CardDescription>Sales, cash/UPI verification, margins, expenses & coach payouts.</CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-brand-primary" />
              Compliance (P0)
            </CardTitle>
            <CardDescription>Audit logs, data retention & member privacy requests below.</CardDescription>
          </CardHeader>
        </Card>
      </div>

      <AdminComplianceConsole />
    </div>
  );
}

export function SuperAdminShell() {
  const { session } = useAuth();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Platform Overview (Super Admin)</h1>
          <p className="text-sm text-ink-muted">
            Multi-tenant SaaS governance. Individual customer health records and private club margins remain inaccessible.
          </p>
        </div>
        <Badge variant="info">Platform Scope Only</Badge>
      </div>

      <AdminComplianceConsole />
    </div>
  );
}
