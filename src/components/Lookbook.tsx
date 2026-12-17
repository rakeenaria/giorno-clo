import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LOOKBOOK_PHOTOS } from '../data/catalog';
import { HeroWelcomeMarquee } from './Hero';
import { ArchiveSection } from './ArchiveSection';
import { AboutSection } from './AboutSection';
import { Reveal } from './Reveal';

const NAVBAR_HEIGHT = 68;
const SCROLL_RATIO = 0.72;
const COLLAPSE_SETTLE_MS = 140;

interface ArchiveAndLookbookProps {
  welcomePassed?: boolean;
}

function scrollWindowInstant(top: number) {
  const html = document.documentElement;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = 'auto';
  window.scrollTo(0, Math.max(0, top));
  html.style.scrollBehavior = prevBehavior;
}

export function ArchiveAndLookbook({
  welcomePassed = false,
}: ArchiveAndLookbookProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const [metrics, setMetrics] = useState({
    blockHeight: 980,
    maxScrollLeft: 2200,
  });
  const [runwayCollapsed, setRunwayCollapsed] = useState(false);

  const slideCompletedRef = useRef(false);
  const runwayCollapsedRef = useRef(false);
  const pendingTargetScrollYRef = useRef<number | null>(null);
  const collapseTimerRef = useRef<number | null>(null);
  const isTouchingPageRef = useRef(false);
  const lastScrollYRef = useRef(0);

  const isProgrammaticScrollRef = useRef(false);
  const lastProgrammaticLeftRef = useRef(0);
  const userInteractingRef = useRef(false);
  const interactTimerRef = useRef<number | null>(null);

  const touchStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    axis: 'x' | 'y' | null;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    axis: null,
  });

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollY: number;
    axis: 'x' | 'y' | null;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    startScrollY: 0,
    axis: null,
  });

  const clearCollapseTimer = () => {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  };

  const collapseRunway = () => {
    if (runwayCollapsedRef.current) return;
    clearCollapseTimer();

    const runway = runwayRef.current;
    const sticky = stickyRef.current;
    if (!runway || !sticky) return;

    const travel = Math.max(0, runway.offsetHeight - sticky.offsetHeight);
    const rect = runway.getBoundingClientRect();
    const scrolled = NAVBAR_HEIGHT - rect.top;
    const shift = travel > 0 && scrolled > 0 ? Math.min(scrolled, travel) : 0;

    // Precompute exact scrollY BEFORE React shrinks runway height so browser
    // auto-clamping at document bottom never causes a double shift.
    pendingTargetScrollYRef.current =
      shift > 0.5 ? Math.max(0, window.scrollY - shift) : null;
    if (shift > 0.5 && dragStateRef.current.active && dragStateRef.current.axis === 'y') {
      dragStateRef.current.startScrollY = Math.max(
        0,
        dragStateRef.current.startScrollY - shift
      );
    }
    runwayCollapsedRef.current = true;
    setRunwayCollapsed(true);
  };

  const scheduleCollapse = (delayMs = COLLAPSE_SETTLE_MS) => {
    if (runwayCollapsedRef.current || !slideCompletedRef.current) return;
    clearCollapseTimer();
    if (isTouchingPageRef.current) return;

    collapseTimerRef.current = window.setTimeout(() => {
      collapseTimerRef.current = null;
      if (!isTouchingPageRef.current) {
        collapseRunway();
      }
    }, delayMs);
  };

  // Synchronously adjust scrollY before browser paint when collapsing the sticky runway
  useLayoutEffect(() => {
    if (!runwayCollapsed || pendingTargetScrollYRef.current === null) return;
    const targetY = pendingTargetScrollYRef.current;
    pendingTargetScrollYRef.current = null;
    scrollWindowInstant(targetY);
  }, [runwayCollapsed]);

  // Track active touches globally so runway collapse never interrupts iOS momentum gestures
  useEffect(() => {
    const onTouchStart = () => {
      isTouchingPageRef.current = true;
      clearCollapseTimer();
    };
    const onTouchEnd = () => {
      isTouchingPageRef.current = false;
      if (slideCompletedRef.current && !runwayCollapsedRef.current) {
        scheduleCollapse(COLLAPSE_SETTLE_MS);
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      clearCollapseTimer();
      if (interactTimerRef.current !== null) {
        window.clearTimeout(interactTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const measure = () => {
      if (runwayCollapsedRef.current) return;
      const sticky = stickyRef.current;
      const scroller = scrollerRef.current;
      if (!sticky || !scroller) return;

      const blockHeight = sticky.offsetHeight || 980;
      const maxScrollLeft = Math.max(
        0,
        scroller.scrollWidth - scroller.clientWidth
      );

      setMetrics((prev) =>
        prev.blockHeight === blockHeight && prev.maxScrollLeft === maxScrollLeft
          ? prev
          : { blockHeight, maxScrollLeft }
      );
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

  // One-time scroll-linked horizontal slide: once completed, stays unlocked permanently
  useEffect(() => {
    if (runwayCollapsed) return;

    let rafId = 0;
    lastScrollYRef.current = window.scrollY;

    const update = () => {
      if (runwayCollapsedRef.current) return;
      const runway = runwayRef.current;
      const scroller = scrollerRef.current;
      if (!runway || !scroller) return;

      const currentScrollY = window.scrollY;
      const scrolledUp = currentScrollY < lastScrollYRef.current - 2;
      lastScrollYRef.current = currentScrollY;

      // Once completed, never rewind; collapse immediately on upward reversal or once scroll settles
      if (slideCompletedRef.current) {
        if (scrolledUp) {
          collapseRunway();
        } else {
          scheduleCollapse(COLLAPSE_SETTLE_MS);
        }
        return;
      }

      const rect = runway.getBoundingClientRect();
      const travel = rect.height - metrics.blockHeight;
      const scrolled = NAVBAR_HEIGHT - rect.top;
      const progress =
        travel > 0 ? Math.min(1, Math.max(0, scrolled / travel)) : 0;

      if (!userInteractingRef.current && metrics.maxScrollLeft > 0) {
        const targetLeft =
          progress >= 0.99
            ? metrics.maxScrollLeft
            : progress * metrics.maxScrollLeft;

        if (Math.abs(scroller.scrollLeft - targetLeft) > 0.5) {
          isProgrammaticScrollRef.current = true;
          lastProgrammaticLeftRef.current = targetLeft;
          scroller.scrollLeft = targetLeft;
          requestAnimationFrame(() => {
            isProgrammaticScrollRef.current = false;
          });
        }
      }

      if (progress >= 0.99) {
        slideCompletedRef.current = true;
        scheduleCollapse(COLLAPSE_SETTLE_MS);
      }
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
  }, [metrics, runwayCollapsed]);

  // Keep vertical progress synced ONLY during deliberate horizontal swipe/drag before one-time completion
  const handleHorizontalScroll = () => {
    if (
      isProgrammaticScrollRef.current ||
      runwayCollapsedRef.current ||
      !userInteractingRef.current
    ) {
      return;
    }

    const runway = runwayRef.current;
    const scroller = scrollerRef.current;
    if (!runway || !scroller || metrics.maxScrollLeft <= 0) return;

    if (Math.abs(scroller.scrollLeft - lastProgrammaticLeftRef.current) < 2) {
      return;
    }

    const hProgress = Math.min(
      1,
      Math.max(0, scroller.scrollLeft / metrics.maxScrollLeft)
    );

    if (hProgress >= 0.99 && !slideCompletedRef.current) {
      slideCompletedRef.current = true;
      scheduleCollapse(COLLAPSE_SETTLE_MS);
      return;
    }

    if (slideCompletedRef.current) return;

    const rect = runway.getBoundingClientRect();
    const travel = rect.height - metrics.blockHeight;
    if (travel <= 0) return;

    const isPinnedZone =
      rect.top <= NAVBAR_HEIGHT + 24 &&
      rect.bottom >= NAVBAR_HEIGHT + metrics.blockHeight - 24;

    if (isPinnedZone) {
      const runwayDocTop = rect.top + window.scrollY;
      const targetScrollY =
        runwayDocTop - NAVBAR_HEIGHT + hProgress * travel;

      if (Math.abs(window.scrollY - targetScrollY) > 2) {
        scrollWindowInstant(targetScrollY);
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

  // Directional touch detection: vertical swipes scroll the page natively; horizontal swipes slide gallery
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    touchStateRef.current = {
      active: true,
      startX: touch.clientX,
      startY: touch.clientY,
      axis: null,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStateRef.current.active || e.touches.length !== 1) return;
    if (touchStateRef.current.axis !== null) return;

    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - touchStateRef.current.startX);
    const dy = Math.abs(touch.clientY - touchStateRef.current.startY);

    if (dx < 8 && dy < 8) return;

    if (dx > dy * 1.2) {
      touchStateRef.current.axis = 'x';
      if (interactTimerRef.current !== null) {
        window.clearTimeout(interactTimerRef.current);
        interactTimerRef.current = null;
      }
      userInteractingRef.current = true;
    } else {
      touchStateRef.current.axis = 'y';
      userInteractingRef.current = false;
    }
  };

  const handleTouchEnd = () => {
    const wasHorizontal = touchStateRef.current.axis === 'x';
    touchStateRef.current.active = false;
    touchStateRef.current.axis = null;
    if (wasHorizontal) {
      scheduleInteractionEnd(220);
    }
  };

  // Mouse wheel / trackpad: only mark horizontal interaction for genuine horizontal wheel deltas
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
      if (interactTimerRef.current !== null) {
        window.clearTimeout(interactTimerRef.current);
        interactTimerRef.current = null;
      }
      userInteractingRef.current = true;
      scheduleInteractionEnd(160);
    }
  };

  // Directional mouse drag: horizontal drag slides lookbook, vertical drag scrolls the page
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startScrollLeft: scroller.scrollLeft,
      startScrollY: window.scrollY,
      axis: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || e.pointerId !== drag.pointerId) return;

    if ((e.buttons & 1) === 0) {
      handlePointerEnd(e);
      return;
    }

    const scroller = scrollerRef.current;
    if (!scroller) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.axis === null) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;

      drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      try {
        scroller.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture is unavailable
      }

      if (drag.axis === 'x') {
        if (interactTimerRef.current !== null) {
          window.clearTimeout(interactTimerRef.current);
          interactTimerRef.current = null;
        }
        userInteractingRef.current = true;
      } else {
        userInteractingRef.current = false;
      }
    }

    if (drag.axis === 'x') {
      scroller.scrollLeft = drag.startScrollLeft - dx;
    } else {
      scrollWindowInstant(drag.startScrollY - dy);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;

    const wasHorizontal = drag.axis === 'x';
    drag.active = false;
    drag.axis = null;

    if (scrollerRef.current) {
      try {
        if (scrollerRef.current.hasPointerCapture(e.pointerId)) {
          scrollerRef.current.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore if capture already released
      }
    }

    if (wasHorizontal) {
      scheduleInteractionEnd(180);
    }
  };

  return (
    <>
      <div className="relative w-full bg-white pb-[68px]">
        <HeroWelcomeMarquee visible={welcomePassed} />
        <ArchiveSection />
      </div>

      <div
        ref={runwayRef}
        data-sticky-runway={runwayCollapsed ? undefined : ''}
        className="relative w-full bg-white"
        style={runwayCollapsed ? undefined : { height: `${runwayHeight}px` }}
      >
        <div
          ref={stickyRef}
          data-sticky-content={runwayCollapsed ? undefined : ''}
          className={`w-full bg-white ${
            runwayCollapsed ? '' : 'sticky top-[68px]'
          }`}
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
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onLostPointerCapture={handlePointerEnd}
              onDragStart={(e) => e.preventDefault()}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              className="no-scrollbar flex w-full cursor-grab flex-nowrap gap-[12px] overflow-x-auto overflow-y-hidden px-[12px] select-none active:cursor-grabbing touch-manipulation"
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
                    className="pointer-events-none h-full w-full object-cover object-center select-none"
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

          <AboutSection />
        </div>
      </div>
    </>
  );
}
