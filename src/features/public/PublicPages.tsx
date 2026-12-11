import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Languages,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { p0Service } from '@/services/p0/p0Service';
import { p3Service } from '@/services/p3/p3Service';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

const PRODUCT_PREVIEW = [
  {
    name: 'Formula 1 Shake Mix',
    subtitle: 'Daily balanced morning nutrition shake',
    image: '/images/product-formula1.jpg',
    tag: 'Morning Core',
  },
  {
    name: 'Afresh Energy Infusion',
    subtitle: 'Refreshing herbal tea extract beverage',
    image: '/images/product-afresh.jpg',
    tag: 'Hydration & Energy',
  },
  {
    name: 'Personalised Protein',
    subtitle: 'Soy & whey protein support for daily goals',
    image: '/images/product-protein.jpg',
    tag: 'Protein Support',
  },
];

export function PublicHomePage() {
  const storiesQuery = useQuery({
    queryKey: ['public-stories-preview'],
    queryFn: () => p3Service.listPublishedStories(),
  });

  return (
    <div className="space-y-14 py-2">
      {/* Split Studio Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="overflow-hidden rounded-2xl border border-[#CBE0D5] bg-surface shadow-elevated"
      >
        <div className="grid items-center lg:grid-cols-12">
          <div className="space-y-6 p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE0D5] bg-brand-tint px-3.5 py-1 text-xs font-semibold text-brand-primary">
              <Sparkles className="h-3.5 w-3.5 text-brand-secondary" />
              SVH Nutrition Centre • India
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
              Daily nutrition club guidance, body progress tracking &amp; multilingual wellness —{' '}
              <span className="text-brand-secondary">unified in SVH 360.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-muted">
              Experience a structured 4-day morning nutrition trial with Formula 1 shake and Afresh servings, initial and
              Day-4 body composition reviews, and supportive community habits in English, Telugu, and Hindi.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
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

            <div className="flex flex-wrap gap-4 border-t border-line pt-5 text-xs font-medium text-ink-muted">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-secondary" />
                DPDP Consent &amp; Tenant Isolation
              </span>
              <span className="flex items-center gap-1.5">
                <Languages className="h-4 w-4 text-brand-secondary" />
                English • తెలుగు • हिन्दी
              </span>
            </div>
          </div>

          <div className="relative h-72 bg-brand-tint sm:h-96 lg:col-span-5 lg:h-full lg:min-h-[460px]">
            <img
              src="/images/hero-wellness.jpg"
              alt="Fresh morning nutrition shake and golden herbal infusion at SVH Nutrition Centre"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-4 bottom-4 rounded-xl border border-white/60 bg-white/90 p-3.5 shadow-card backdrop-blur-md">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">4-Day Club Trial Experience</span>
                <Badge variant="success">4 F1 + 4 Afresh</Badge>
              </div>
              <p className="mt-1 text-[11px] text-ink-muted">
                Includes Day-1 &amp; Day-4 body composition review and guided wellness check-ins.
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 3-Step Wellness Journey */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <Badge variant="default">How It Works</Badge>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">Your Structured Club Wellness Journey</h2>
          <p className="text-sm text-ink-muted">
            Designed around consistency, transparent progress tracking, and realistic Indian home meals.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Initial Visit & Consent',
              subtitle: 'Day-1 check-up & personal privacy controls',
              body: 'Transparent registration with granular consent settings and baseline body composition analysis.',
              accent: 'bg-brand-tint text-brand-primary',
            },
            {
              step: '02',
              title: '4-Day Club Trial',
              subtitle: 'Default ₹1,000 trial (configurable per club)',
              body: '4 Formula 1 shake servings, 4 Afresh servings, morning nutrition education & Day-4 comparison.',
              accent: 'bg-brand-goldTint text-[#92400E]',
            },
            {
              step: '03',
              title: 'Ongoing Monthly Habits',
              subtitle: 'Default ₹6,500 / 30 days (configurable)',
              body: 'Weekly check-ups, balanced food plate challenges, and multilingual progress explanations.',
              accent: 'bg-[#E6F6EE] text-[#146C43]',
            },
          ].map((item) => (
            <Card key={item.step} className="group transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated">
              <CardHeader>
                <span className={`mb-2 inline-flex w-fit rounded-lg px-2.5 py-1 text-xs font-bold ${item.accent}`}>
                  STEP {item.step}
                </span>
                <CardTitle className="text-lg">{item.title}</CardTitle>
                <CardDescription>{item.subtitle}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-ink-muted">{item.body}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured Nutrition Showcase with Studio Product Photos */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <Badge variant="default">Verified Catalogue</Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-ink">Daily Club Nutrition Highlights</h2>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/services">Explore Club Services</Link>
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {PRODUCT_PREVIEW.map((item) => (
            <Card key={item.name} className="group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated">
              <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-canvas">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <Badge className="absolute left-3 top-3 border-white/60 bg-white/90 text-ink backdrop-blur-sm">
                  {item.tag}
                </Badge>
              </div>
              <CardHeader>
                <CardTitle>{item.name}</CardTitle>
                <CardDescription>{item.subtitle}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Approved Result Stories */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <Badge variant="default" className="mb-1.5">
              Community Experiences
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-ink">Approved Result Stories</h2>
          </div>
          <Link to="/stories" className="text-sm font-semibold text-brand-primary hover:underline">
            View all stories →
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {(storiesQuery.data ?? []).slice(0, 2).map((s) => (
            <Card key={s.id} className="border-l-4 border-l-brand-secondary">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="outline">{s.clubName}</Badge>
                  <span className="flex items-center gap-1 rounded-full bg-brand-goldTint px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {s.rating}/5
                  </span>
                </div>
                <CardTitle className="pt-2 text-lg">{s.title}</CardTitle>
                <CardDescription>Shared by {s.authorDisplayName}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-ink-muted">{s.storyText}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="rounded-xl border border-line bg-surface p-6 text-xs text-ink-muted">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <span className="font-semibold text-ink">SVH Nutrition Centre</span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand-secondary" />
              Hyderabad, India
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-brand-secondary" />
              +91-9000000001
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>Independent software platform (not an official Herbalife product).</span>
            <Link to="/onboard-club" className="font-medium text-brand-secondary underline">
              Partner Your Nutrition Club
            </Link>
            <Link to="/login" className="font-medium text-brand-primary underline">
              Draft Privacy &amp; Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-6 py-4">
      <Card className="overflow-hidden">
        <div className="grid items-center md:grid-cols-12">
          <div className="space-y-4 p-8 md:col-span-7">
            <Badge variant="default">Our Mission</Badge>
            <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink">
              <HeartHandshake className="h-6 w-6 text-brand-secondary" />
              About SVH Nutrition Centre &amp; SVH 360
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              SVH Nutrition Centre conducts daily morning wellness gatherings featuring Formula 1 nutritional shakes,
              Afresh beverages, balanced Indian food plate education, and weekly body composition check-ups.
            </p>
            <p className="text-sm leading-relaxed text-ink-muted">
              <strong>SVH 360</strong> digitises attendance, membership serving balances, body composition history, and
              multilingual educational explanations while maintaining strict privacy and multi-tenant isolation for
              participating independent nutrition centres.
            </p>
          </div>
          <div className="h-64 bg-canvas md:col-span-5 md:h-full">
            <img
              src="/images/carousel-plate.jpg"
              alt="Balanced Indian wellness plate"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

export function ServicesPage() {
  return (
    <div className="space-y-6 py-4">
      <div className="space-y-1.5">
        <Badge variant="default">Club Programmes</Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Our Nutrition Club Services</h1>
        <p className="text-sm text-ink-muted">All plan prices, durations, and serving rules remain configurable per club.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Badge variant="outline" className="w-fit">
              Introductory Experience
            </Badge>
            <CardTitle className="pt-1 text-xl">4-Day Nutrition Trial</CardTitle>
            <CardDescription>Default ₹1,000 (configurable per club)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-ink-muted">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              4 Formula 1 Shake servings &amp; 4 Afresh servings
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              Initial + Day-4 Body Analysis &amp; Progress Comparison
            </p>
            <Button variant="outline" className="mt-2 w-full" asChild>
              <Link to="/book-trial">Book 4-Day Trial</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-2 border-brand-primary">
          <CardHeader>
            <Badge variant="success" className="w-fit">
              Most Popular
            </Badge>
            <CardTitle className="pt-1 text-xl">30-Day Monthly Membership</CardTitle>
            <CardDescription>Default ₹6,500 (configurable per club)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-ink-muted">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              30 Formula 1 &amp; 30 Afresh club servings tracked independently
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-brand-secondary" />
              Weekly check-ups, community challenges &amp; English/Telugu/Hindi summaries
            </p>
            <Button className="mt-2 w-full" asChild>
              <Link to="/book-trial">Enquire at Club</Link>
            </Button>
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
    <div className="mx-auto max-w-xl py-4">
      <Card className="shadow-elevated">
        <CardHeader className="border-b border-line bg-brand-tint/40">
          <Badge variant="default" className="w-fit">
            Guest Invitation
          </Badge>
          <CardTitle className="text-xl">Book a 4-Day Club Trial</CardTitle>
          <CardDescription>
            Visit an independent nutrition centre near you for your initial wellness check-up.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          {submitted ? (
            <div className="space-y-3 rounded-lg bg-brand-tint/50 p-5 text-sm text-brand-primary">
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
              className="space-y-3.5"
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
              <div className="grid grid-cols-2 gap-3">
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
                <Input
                  id="bt-ref"
                  placeholder="e.g. SVH-AARAV10"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                />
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
