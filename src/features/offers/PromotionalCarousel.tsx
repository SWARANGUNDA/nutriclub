import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Sparkles, Trophy } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p3Service } from '@/services/p3/p3Service';
import { formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/shared/ToastProvider';

interface CarouselSlide {
  id: string;
  kind: 'offer' | 'challenge';
  badge: string;
  title: string;
  description: string;
  meta: string;
}

export function PromotionalCarousel() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clubId = session?.activeClubId ?? '';
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchStartX = React.useRef<number | null>(null);

  const campaignsQuery = useQuery({
    queryKey: ['p3-active-campaigns', clubId],
    queryFn: () => p3Service.listActiveCampaigns(clubId),
    enabled: Boolean(clubId),
  });

  const slides: CarouselSlide[] = React.useMemo(() => {
    if (!campaignsQuery.data) return [];
    const offerSlides: CarouselSlide[] = campaignsQuery.data.offers.map((o) => ({
      id: o.id,
      kind: 'offer',
      badge: o.accentLabel,
      title: o.title,
      description: o.description,
      meta: `Valid until ${formatShortDate(o.endDate)} • ${o.eligibility}`,
    }));
    const challengeSlides: CarouselSlide[] = campaignsQuery.data.challenges.map((c) => ({
      id: c.id,
      kind: 'challenge',
      badge: `${c.durationDays}-DAY CHALLENGE`,
      title: c.title,
      description: c.description,
      meta: `${c.participantsCount} members enrolled • Ends ${formatShortDate(c.endDate)}`,
    }));
    return [...offerSlides, ...challengeSlides];
  }, [campaignsQuery.data]);

  const activateOfferMutation = useMutation({
    mutationFn: (offerId: string) => p3Service.activateOffer(clubId, offerId, session!.user.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p3-active-campaigns', clubId] });
      toast({ title: 'Offer activated', description: 'Saved to your redeemed offers.', variant: 'success' });
    },
    onError: (err) => {
      toast({ title: 'Notice', description: err instanceof Error ? err.message : 'Unable to activate', variant: 'info' });
    },
  });

  const enrollChallengeMutation = useMutation({
    mutationFn: (challengeId: string) => p3Service.enrollInChallenge(clubId, challengeId, session!.user.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p3-active-campaigns', clubId] });
      toast({ title: 'Challenge joined', description: 'Track consistency with your club!', variant: 'success' });
    },
  });

  // Respect prefers-reduced-motion for auto-rotation (6s interval)
  React.useEffect(() => {
    if (paused || slides.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((idx) => (idx + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (slides.length === 0) return null;

  const safeIndex = activeIndex % slides.length;
  const current = slides[safeIndex]!;

  const prev = () => setActiveIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setActiveIndex((i) => (i + 1) % slides.length);

  return (
    <section
      aria-label="Club Offers and Challenges Promotional Carousel"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') prev();
        if (e.key === 'ArrowRight') next();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        if (touchStartX.current - endX > 40) next();
        if (endX - touchStartX.current > 40) prev();
        touchStartX.current = null;
      }}
      className="relative overflow-hidden rounded-lg border border-[#CFE3D9] bg-surface shadow-[0_1px_2px_rgba(23,37,31,0.04)]"
    >
      <div className="flex flex-col justify-between gap-4 bg-gradient-to-r from-[#153F32] to-[#205A47] p-5 text-white sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge className="border-0 bg-white/15 text-white">
              {current.kind === 'offer' ? (
                <Sparkles className="mr-1 h-3 w-3" />
              ) : (
                <Trophy className="mr-1 h-3 w-3" />
              )}
              {current.badge}
            </Badge>
            <span className="text-xs text-white/80">
              {safeIndex + 1} / {slides.length}
            </span>
          </div>
          <h3 className="text-lg font-semibold tracking-tight sm:text-xl">{current.title}</h3>
          <p className="max-w-2xl text-sm text-white/90">{current.description}</p>
          <p className="text-xs text-white/75">{current.meta}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              if (current.kind === 'offer') {
                activateOfferMutation.mutate(current.id);
              } else {
                enrollChallengeMutation.mutate(current.id);
              }
            }}
          >
            {current.kind === 'offer' ? 'Activate Offer' : 'Join Challenge'}
          </Button>
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="flex items-center justify-between border-t border-line bg-surface px-4 py-2">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Campaign slides">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`View slide ${idx + 1}: ${s.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIndex ? 'w-6 bg-brand-primary' : 'w-2 bg-line hover:bg-ink-subtle'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Previous campaign" onClick={prev}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Next campaign" onClick={next}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
