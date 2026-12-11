import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, HeartHandshake, MapPin, Phone, Star } from 'lucide-react';
import { p0Service } from '@/services/p0/p0Service';
import { p3Service } from '@/services/p3/p3Service';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

export function PublicHomePage() {
  const storiesQuery = useQuery({
    queryKey: ['public-stories-preview'],
    queryFn: () => p3Service.listPublishedStories(),
  });

  return (
    <div className="space-y-12 py-4">
      <section className="rounded-lg border border-line bg-surface p-8 sm:p-12">
        <Badge variant="default" className="mb-4">
          SVH Nutrition Centre • India
        </Badge>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Daily nutrition club guidance, body progress tracking & multilingual wellness support — in SVH 360.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Experience a structured 4-day morning nutrition trial with Formula 1 shake and Afresh servings, initial and
          Day-4 body composition reviews, and supportive community habits.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/book-trial">
              Book a 4-Day Trial
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link to="/login">Member &amp; Club Login</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>1. Initial Visit &amp; Consent</CardTitle>
            <CardDescription>Transparent DPDP-aligned registration &amp; Day-1 body analysis.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Your privacy preferences and coach-sharing choices stay under your control from Day 1.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>2. 4-Day Club Trial</CardTitle>
            <CardDescription>Default ₹1,000 trial (configurable per club).</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Includes 4 Formula 1 servings, 4 Afresh servings, morning nutrition education &amp; Day-4 comparison.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>3. Ongoing Monthly Habits</CardTitle>
            <CardDescription>Default ₹6,500 / 30 days (configurable per club).</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-ink-muted">
            Weekly body composition tracking, balanced food plate challenges, and English/Telugu/Hindi wellness notes.
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-ink">Approved Community Stories</h2>
          <Link to="/stories" className="text-sm font-medium text-brand-primary hover:underline">
            View all stories
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {(storiesQuery.data ?? []).slice(0, 2).map((s) => (
            <Card key={s.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{s.clubName}</Badge>
                  <span className="flex items-center gap-1 text-xs font-medium text-semantic-warning">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {s.rating}/5
                  </span>
                </div>
                <CardTitle className="pt-2">{s.title}</CardTitle>
                <CardDescription>By {s.authorDisplayName}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-ink-muted">{s.storyText}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-ink-muted">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            SVH Nutrition Centre, Hyderabad, India
          </span>
          <span className="flex items-center gap-1">
            <Phone className="h-3.5 w-3.5" />
            +91-9000000001
          </span>
        </div>
        <div className="flex gap-4">
          <span>SVH 360 is an independent platform (not an official Herbalife product).</span>
          <Link to="/login" className="underline">
            Draft Privacy &amp; Terms
          </Link>
        </div>
      </footer>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-6 py-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <HeartHandshake className="h-6 w-6 text-brand-primary" />
            About SVH Nutrition Centre &amp; SVH 360
          </CardTitle>
          <CardDescription>Community-centred morning nutrition and habit coaching in India.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            SVH Nutrition Centre conducts daily morning wellness gatherings featuring Formula 1 nutritional shakes,
            Afresh beverages, balanced Indian food plate education, and weekly body composition check-ups.
          </p>
          <p>
            <strong>SVH 360</strong> digitises attendance, membership serving balances, body composition history, and
            multilingual educational explanations while maintaining strict privacy and multi-tenant isolation for
            participating independent nutrition centres.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function ServicesPage() {
  return (
    <div className="space-y-6 py-4">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Our Nutrition Club Services</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>4-Day Nutrition Trial</CardTitle>
            <CardDescription>Configurable club intro programme (default ₹1,000)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-ink-muted">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              4 Formula 1 Shake servings &amp; 4 Afresh servings
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              Initial + Day-4 Body Analysis &amp; Progress Comparison
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>30-Day Monthly Membership</CardTitle>
            <CardDescription>Configurable monthly habit support (default ₹6,500)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-ink-muted">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              30 Formula 1 &amp; 30 Afresh club servings tracked independently
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              Weekly check-ups, community challenges &amp; English/Telugu/Hindi summaries
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function BookTrialPage() {
  const { toast } = useToast();
  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [clubId, setClubId] = React.useState('');
  const [preferredTrialDate, setPreferredTrialDate] = React.useState('2026-12-15');
  const [referralCode, setReferralCode] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [submitted, setSubmitted] = React.useState(false);

  const clubsQuery = useQuery({
    queryKey: ['public-trial-clubs'],
    queryFn: () => p0Service.listActiveClubs(),
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      p3Service.submitPublicTrialBooking({
        clubId: clubId || clubsQuery.data?.[0]?.id || '',
        fullName,
        phone,
        email,
        preferredTrialDate,
        referralCode: referralCode.trim() || undefined,
        notes,
      }),
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: 'Trial booking received', description: 'A club coach will contact you shortly.', variant: 'success' });
    },
  });

  return (
    <div className="mx-auto max-w-lg py-4">
      <Card>
        <CardHeader>
          <CardTitle>Book a 4-Day Club Trial</CardTitle>
          <CardDescription>Visit an independent nutrition centre near you for your initial wellness check-up.</CardDescription>
        </CardHeader>
        <CardContent>
          {submitted ? (
            <div className="space-y-3 rounded-md bg-brand-tint/40 p-4 text-sm text-brand-primary">
              <p className="font-semibold">Trial booking recorded!</p>
              <p>Our club team has received your enquiry and preferred visit date ({preferredTrialDate}).</p>
              <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
                Book another guest
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                bookMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <Label htmlFor="bt-club">Preferred Nutrition Club</Label>
                <select
                  id="bt-club"
                  value={clubId || clubsQuery.data?.[0]?.id || ''}
                  onChange={(e) => setClubId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm"
                >
                  {(clubsQuery.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="bt-name">Full Name</Label>
                <Input id="bt-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="bt-phone">Phone</Label>
                  <Input id="bt-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="bt-date">Preferred Date</Label>
                  <Input
                    id="bt-date"
                    type="date"
                    required
                    value={preferredTrialDate}
                    onChange={(e) => setPreferredTrialDate(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="bt-email">Email (optional)</Label>
                <Input id="bt-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="bt-ref">Referral Code (optional)</Label>
                <Input id="bt-ref" placeholder="e.g. SVH-AARAV10" value={referralCode} onChange={(e) => setReferralCode(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="bt-notes">Notes</Label>
                <Textarea id="bt-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={bookMutation.isPending}>
                Request 4-Day Trial
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
