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
  imageUrl: string;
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
      imageUrl: '/images/hero-wellness.jpg',
    }));
    const challengeSlides: CarouselSlide[] = campaignsQuery.data.challenges.map((c) => ({
      id: c.id,
      kind: 'challenge',
      badge: `${c.durationDays}-DAY CHALLENGE`,
      title: c.title,
      description: c.description,
      meta: `${c.participantsCount} members enrolled • Ends ${formatShortDate(c.endDate)}`,
      imageUrl: '/images/carousel-plate.jpg',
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
      className="overflow-hidden rounded-xl border border-[#CBE0D5] bg-surface shadow-card"
    >
      <div className="grid items-stretch bg-gradient-to-r from-[#153F32] via-[#1B5140] to-[#236A53] text-white md:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 p-6 md:col-span-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge className="border-0 bg-[#E8B24B] text-[#17251F] font-semibold">
                {current.kind === 'offer' ? (
                  <Sparkles className="mr-1 h-3 w-3" />
                ) : (
                  <Trophy className="mr-1 h-3 w-3" />
                )}
                {current.badge}
              </Badge>
              <span className="text-xs text-white/75">
                {safeIndex + 1} / {slides.length}
              </span>
            </div>
            <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">{current.title}</h3>
            <p className="max-w-2xl text-sm leading-relaxed text-white/90">{current.description}</p>
            <p className="text-xs text-white/75">{current.meta}</p>
          </div>

          <div className="pt-1">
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

        <div className="relative hidden overflow-hidden md:col-span-4 md:block">
          <img src={current.imageUrl} alt={current.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#236A53] via-transparent to-transparent" />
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
                  idx === safeIndex ? 'w-7 bg-brand-primary' : 'w-2 bg-line hover:bg-ink-subtle'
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
