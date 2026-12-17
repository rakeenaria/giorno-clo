import { useEffect, useRef, useState } from 'react';
import { LOOKBOOK_PHOTOS } from '../data/catalog';
import { HeroWelcomeMarquee } from './Hero';
import { ArchiveSection } from './ArchiveSection';
import { AboutSection } from './AboutSection';
import { Reveal } from './Reveal';

const NAVBAR_HEIGHT = 68;
const SCROLL_RATIO = 0.72;

interface ArchiveAndLookbookProps {
  welcomePassed?: boolean;
}

export function ArchiveAndLookbook({
  welcomePassed = false,
}: ArchiveAndLookbookProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const [metrics, setMetrics] = useState({
    blockHeight: 980,
    maxScrollLeft: 2600,
  });
  const [slideFinished, setSlideFinished] = useState(false);

  const isProgrammaticScrollRef = useRef(false);
  const lastProgrammaticLeftRef = useRef(0);
  const userInteractingRef = useRef(false);
  const interactTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startScrollLeft: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });

  useEffect(() => {
    return () => {
      if (interactTimerRef.current !== null) {
        window.clearTimeout(interactTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const measure = () => {
      const sticky = stickyRef.current;
      const scroller = scrollerRef.current;
      if (!sticky || !scroller) return;

      const blockHeight = sticky.offsetHeight || 980;
      const maxScrollLeft = Math.max(
        0,
        scroller.scrollWidth - scroller.clientWidth
      );

      setMetrics({ blockHeight, maxScrollLeft });
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (stickyRef.current) ro.observe(stickyRef.current);
    if (scrollerRef.current) ro.observe(scrollerRef.current);
    window.addEventListener('resize', measure, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const extraRunway = Math.round(metrics.maxScrollLeft * SCROLL_RATIO);
  const runwayHeight = metrics.blockHeight + extraRunway;

  // Bidirectional scroll-linked horizontal slide (works both scrolling down AND back up)
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const runway = runwayRef.current;
      const scroller = scrollerRef.current;
      if (!runway || !scroller) return;

      const rect = runway.getBoundingClientRect();
      const travel = rect.height - metrics.blockHeight;
      const scrolled = NAVBAR_HEIGHT - rect.top;
      const progress =
        travel > 0 ? Math.min(1, Math.max(0, scrolled / travel)) : 0;

      if (!userInteractingRef.current && metrics.maxScrollLeft > 0) {
        const targetLeft = progress * metrics.maxScrollLeft;
        if (Math.abs(scroller.scrollLeft - targetLeft) > 0.5) {
          isProgrammaticScrollRef.current = true;
          lastProgrammaticLeftRef.current = targetLeft;
          scroller.scrollLeft = targetLeft;
          requestAnimationFrame(() => {
            isProgrammaticScrollRef.current = false;
          });
        }
      }

      const effectiveProgress =
        userInteractingRef.current && metrics.maxScrollLeft > 0
          ? Math.min(1, Math.max(0, scroller.scrollLeft / metrics.maxScrollLeft))
          : progress;

      setSlideFinished((prev) => {
        if (!prev && effectiveProgress >= 0.99) return true;
        if (prev && effectiveProgress <= 0.9) return false;
        return prev;
      });
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [metrics]);

  // Keep vertical progress synced when user manually swipes/drags the gallery horizontally while pinned
  const handleHorizontalScroll = () => {
    if (isProgrammaticScrollRef.current) return;

    const runway = runwayRef.current;
    const scroller = scrollerRef.current;
    if (!runway || !scroller || metrics.maxScrollLeft <= 0) return;

    // Ignore late-firing scroll events caused by our own vertical->horizontal sync
    if (
      !userInteractingRef.current &&
      Math.abs(scroller.scrollLeft - lastProgrammaticLeftRef.current) < 2
    ) {
      return;
    }

    const rect = runway.getBoundingClientRect();
    const travel = rect.height - metrics.blockHeight;
    if (travel <= 0) return;

    const isPinnedZone =
      rect.top <= NAVBAR_HEIGHT + 24 &&
      rect.bottom >= NAVBAR_HEIGHT + metrics.blockHeight - 24;

    if (isPinnedZone) {
      const hProgress = Math.min(
        1,
        Math.max(0, scroller.scrollLeft / metrics.maxScrollLeft)
      );
      setSlideFinished((prev) => {
        if (!prev && hProgress >= 0.99) return true;
        if (prev && hProgress <= 0.9) return false;
        return prev;
      });
      const runwayDocTop = rect.top + window.scrollY;
      const targetScrollY =
        runwayDocTop - NAVBAR_HEIGHT + hProgress * travel;

      if (Math.abs(window.scrollY - targetScrollY) > 2) {
        window.scrollTo({
          top: targetScrollY,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    }
  };

  const scheduleInteractionEnd = (delayMs: number) => {
    if (interactTimerRef.current !== null) {
      window.clearTimeout(interactTimerRef.current);
    }
    interactTimerRef.current = window.setTimeout(() => {
      userInteractingRef.current = false;
      interactTimerRef.current = null;
    }, delayMs);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (interactTimerRef.current !== null) {
      window.clearTimeout(interactTimerRef.current);
      interactTimerRef.current = null;
    }
    if (e.pointerType === 'touch') {
      userInteractingRef.current = true;
      return;
    }
    if (e.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    userInteractingRef.current = true;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: scroller.scrollLeft,
    };
    scroller.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const dx = e.clientX - dragStateRef.current.startX;
    scroller.scrollLeft = dragStateRef.current.startScrollLeft - dx;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current.active && scrollerRef.current) {
      try {
        scrollerRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if capture already released
      }
      dragStateRef.current.active = false;
    }
    scheduleInteractionEnd(180);
  };

  return (
    <>
      <div className="relative w-full bg-white pb-[68px]">
        <HeroWelcomeMarquee visible={welcomePassed} />
        <ArchiveSection />
      </div>

      <div
        ref={runwayRef}
        data-sticky-runway
        className="relative w-full bg-white"
        style={{ height: `${runwayHeight}px` }}
      >
        <div
          ref={stickyRef}
          data-sticky-content
          className="sticky top-[68px] w-full bg-white"
        >
          {/* Top of ABOUT Section: Heading + Large Mobile-Width Slide Gallery + Static Pink Logo */}
          <section
            id="about"
            aria-labelledby="about-heading"
            className="w-full bg-white pt-[28px] pb-[24px] scroll-mt-[68px]"
          >
            <Reveal delay={0}>
              <h2
                id="about-heading"
                className="font-sf mb-[22px] text-center text-[17px] font-medium tracking-[0.06em] text-black"
              >
                ABOUT
              </h2>
            </Reveal>

            <div
              ref={scrollerRef}
              onScroll={handleHorizontalScroll}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onLostPointerCapture={handlePointerEnd}
              onDragStart={(e) => e.preventDefault()}
              onTouchStart={() => {
                if (interactTimerRef.current !== null) {
                  window.clearTimeout(interactTimerRef.current);
                  interactTimerRef.current = null;
                }
                userInteractingRef.current = true;
              }}
              onTouchEnd={() => {
                scheduleInteractionEnd(260);
              }}
              className="no-scrollbar flex w-full cursor-grab flex-nowrap gap-[12px] overflow-x-auto px-[12px] select-none active:cursor-grabbing touch-pan-x"
            >
              {LOOKBOOK_PHOTOS.map((photo) => (
                <div
                  key={photo.id}
                  className="aspect-[346/400] w-[86%] shrink-0 overflow-hidden bg-[#f2f2f2]"
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-center select-none pointer-events-none"
                    draggable={false}
                  />
                </div>
              ))}
            </div>

            {/* Static Pink Stretched Giorno Logo visible cleanly below the pinned slide */}
            <Reveal delay={130} yOffset={24} className="mt-[32px]">
              <div className="flex items-center justify-center">
                <img
                  src="/images/logo-stretched.png"
                  alt="Giorno"
                  className="h-[38px] w-auto object-contain select-none"
                  draggable={false}
                />
              </div>
            </Reveal>
          </section>

          <AboutSection slideFinished={slideFinished} />
        </div>
      </div>
    </>
  );
}
