import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Sparkles, Trophy, Users } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p3Service } from '@/services/p3/p3Service';
import { p5Service } from '@/services/p5/p5Service';
import { formatShortDate } from '@/lib/utils';
import { useToast } from '@/components/shared/ToastProvider';

interface CarouselSlide {
  id: string;
  kind: 'offer' | 'challenge';
  badge: string;
  title: string;
  highlight?: string;
  description: string;
  validUntil: string;
  eligibility: string;
  imageUrl: string;
}

function splitTitlePrice(title: string): { main: string; price?: string } {
  const match = title.match(/^(.*?)\s*[—–-]\s*(₹[\d,]+)$/);
  if (!match) return { main: title };
  return { main: match[1]!.trim(), price: match[2]!.trim() };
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

  const walletsQuery = useQuery({
    queryKey: ['p5-carousel-eligibility', clubId, session?.user.id],
    queryFn: () => p5Service.listWallets(clubId, session!.user.id, session!.activeRole),
    enabled: Boolean(clubId && session?.activeRole === 'customer'),
  });

  // V2.15: Hide new-customer-only ₹1,000 trial offers from active monthly members
  const hasActiveMonthly = React.useMemo(
    () =>
      (walletsQuery.data ?? []).some(
        (w) => w.status === 'active' && !/trial/i.test(w.planName) && w.f1Remaining >= 0,
      ),
    [walletsQuery.data],
  );

  const slides: CarouselSlide[] = React.useMemo(() => {
    if (!campaignsQuery.data) return [];
    const offerSlides: CarouselSlide[] = campaignsQuery.data.offers
      .filter((o) => {
        if (hasActiveMonthly && /trial|new guest|first-time/i.test(`${o.title} ${o.eligibility}`)) {
          return false;
        }
        return true;
      })
      .map((o) => {
        const split = splitTitlePrice(o.title);
        return {
          id: o.id,
          kind: 'offer',
          badge: o.accentLabel,
          title: split.main,
          highlight: split.price,
          description: o.description,
          validUntil: `Valid until ${formatShortDate(o.endDate)}`,
          eligibility: o.eligibility,
          imageUrl: '/images/hero-wellness.jpg',
        };
      });
    const challengeSlides: CarouselSlide[] = campaignsQuery.data.challenges.map((c) => ({
      id: c.id,
      kind: 'challenge',
      badge: `${c.durationDays}-DAY CHALLENGE`,
      title: c.title,
      description: c.description,
      validUntil: `Ends ${formatShortDate(c.endDate)}`,
      eligibility: `${c.participantsCount} members enrolled`,
      imageUrl: '/images/carousel-plate.jpg',
    }));
    return [...offerSlides, ...challengeSlides];
  }, [campaignsQuery.data, hasActiveMonthly]);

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
      className="relative overflow-hidden rounded-2xl bg-[#0D3A2B] text-white shadow-elevated"
    >
      {/* Background Split Photography with Smooth Left-to-Right Botanical Blend */}
      <div className="relative grid min-h-[220px] items-center md:grid-cols-12">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-full md:block md:w-[55%]"
          aria-hidden="true"
        >
          <img src={current.imageUrl} alt="" className="h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D3A2B] via-[#0D3A2B]/65 to-transparent" />
        </div>

        {/* Left Content */}
        <div className="relative z-10 space-y-3 px-12 py-6 md:col-span-8 md:pl-14">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FBE082] backdrop-blur-sm">
              {current.kind === 'offer' ? (
                <Sparkles className="h-3 w-3" />
              ) : (
                <Trophy className="h-3 w-3" />
              )}
              {current.badge}
            </span>
            <span className="text-xs font-medium text-white/75">
              {safeIndex + 1} / {slides.length}
            </span>
          </div>

          <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
            {current.title}
            {current.highlight ? (
              <span className="text-[#F5C542]"> — {current.highlight}</span>
            ) : null}
          </h3>

          <p className="max-w-xl text-sm leading-relaxed text-white/90">{current.description}</p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-white/80">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#AEE4C9]" />
              {current.validUntil}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#AEE4C9]" />
              {current.eligibility}
            </span>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                if (current.kind === 'offer') {
                  activateOfferMutation.mutate(current.id);
                } else {
                  enrollChallengeMutation.mutate(current.id);
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#F7E5AE] px-5 py-2 text-xs font-bold text-[#153F32] shadow-sm transition-all hover:bg-[#F3D88B]"
            >
              {current.kind === 'offer' ? 'Activate Offer' : 'Join Challenge'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Side Circular Controls & Bottom Center Pagination Pill */}
      {slides.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous campaign"
            onClick={prev}
            className="absolute left-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next campaign"
            onClick={next}
            className="absolute right-3 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div
            className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 shadow-sm"
            role="tablist"
            aria-label="Campaign slides"
          >
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`View slide ${idx + 1}: ${s.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === safeIndex ? 'w-5 bg-[#153F32]' : 'w-2 bg-[#CBD8D0] hover:bg-ink-subtle'
                }`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
