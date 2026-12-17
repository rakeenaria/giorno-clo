import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ARCHIVE_ITEMS } from '../data/catalog';
import { Reveal } from './Reveal';

const REPEAT_COUNT = 5;
const MIDDLE_SET = Math.floor(REPEAT_COUNT / 2); // set index 2 (items 6, 7, 8)
const ITEM_COUNT = ARCHIVE_ITEMS.length;
const LOOP_ITEMS = Array.from({ length: REPEAT_COUNT }, (_, setIndex) =>
  ARCHIVE_ITEMS.map((item, itemIndex) => ({
    item,
    virtualIndex: setIndex * ITEM_COUNT + itemIndex,
  }))
).flat();

const SIZE_CHART_ROWS = [
  { size: 'M', width: 54, height: 64 },
  { size: 'L', width: 60, height: 67 },
  { size: 'XL', width: 64, height: 70 },
] as const;

export function Archive() {
  const [selectedId, setSelectedId] = useState<string>(ARCHIVE_ITEMS[1].id);
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({});
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const selectedItem =
    ARCHIVE_ITEMS.find((item) => item.id === selectedId) ?? ARCHIVE_ITEMS[1];
  const isSelectedFlipped = Boolean(flippedMap[selectedItem.id]);
  const activeStageImage = isSelectedFlipped
    ? selectedItem.image
    : selectedItem.alternateImage;

  const listRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cycleWidthRef = useRef(0);
  const homeCenterStartRef = useRef(0);
  const normalizeTimerRef = useRef<number | null>(null);
  const clearSuppressTimerRef = useRef<number | null>(null);
  const windowCleanupRef = useRef<(() => void) | null>(null);
  const isAdjustingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({
    active: false,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  });

  const clearWindowListeners = () => {
    windowCleanupRef.current?.();
    windowCleanupRef.current = null;
  };

  const getCenteredScrollLeft = (virtualIndex: number) => {
    const list = listRef.current;
    const card = cardRefs.current[virtualIndex];
    if (!list || !card) return 0;
    const cardLeft =
      card.offsetParent === list
        ? card.offsetLeft
        : card.offsetLeft - list.offsetLeft;
    return cardLeft + card.offsetWidth / 2 - list.clientWidth / 2;
  };

  const measureLoop = () => {
    const c0 = cardRefs.current[0];
    const cNextSet = cardRefs.current[ITEM_COUNT];
    if (!c0 || !cNextSet) return;
    cycleWidthRef.current = cNextSet.offsetLeft - c0.offsetLeft;
    homeCenterStartRef.current = getCenteredScrollLeft(MIDDLE_SET * ITEM_COUNT);
  };

  const silentShiftScroll = (delta: number, keepSnapDisabled = false) => {
    const list = listRef.current;
    if (!list || delta === 0) return;
    isAdjustingRef.current = true;
    const prevSnap = list.style.scrollSnapType;
    list.style.scrollSnapType = 'none';
    list.scrollLeft += delta;
    if (dragRef.current.active) {
      dragRef.current.startScrollLeft += delta;
    }
    // Force layout flush before re-enabling snap so browser does not animate the jump
    void list.offsetLeft;
    list.style.scrollSnapType = keepSnapDisabled ? 'none' : prevSnap;
    requestAnimationFrame(() => {
      isAdjustingRef.current = false;
    });
  };

  const normalizeIntoMiddleSet = (keepSnapDisabled = false) => {
    const list = listRef.current;
    const cycleW = cycleWidthRef.current;
    if (!list || cycleW <= 0) return;

    const minSafe = homeCenterStartRef.current - cycleW * 0.5;
    const maxSafe = homeCenterStartRef.current + cycleW * 1.5;

    if (list.scrollLeft < minSafe) {
      const steps = Math.ceil((minSafe - list.scrollLeft) / cycleW);
      silentShiftScroll(steps * cycleW, keepSnapDisabled);
    } else if (list.scrollLeft > maxSafe) {
      const steps = Math.ceil((list.scrollLeft - maxSafe) / cycleW);
      silentShiftScroll(-steps * cycleW, keepSnapDisabled);
    }
  };

  const recenterForThrow = () => {
    const list = listRef.current;
    const cycleW = cycleWidthRef.current;
    if (!list || cycleW <= 0) return;

    const minMid = homeCenterStartRef.current;
    const maxMid = homeCenterStartRef.current + cycleW;

    if (list.scrollLeft < minMid) {
      const steps = Math.ceil((minMid - list.scrollLeft) / cycleW);
      silentShiftScroll(steps * cycleW, true);
    } else if (list.scrollLeft > maxMid) {
      const steps = Math.ceil((list.scrollLeft - maxMid) / cycleW);
      silentShiftScroll(-steps * cycleW, true);
    }
  };

  const scheduleSettle = (delayMs = 160) => {
    if (normalizeTimerRef.current !== null) {
      window.clearTimeout(normalizeTimerRef.current);
    }
    normalizeTimerRef.current = window.setTimeout(() => {
      normalizeTimerRef.current = null;
      const list = listRef.current;
      if (!list || dragRef.current.dragging) return;
      if (list.style.scrollSnapType === 'none') {
        list.style.scrollSnapType = '';
      }
      normalizeIntoMiddleSet();
    }, delayMs);
  };

  const findNearestCardIndex = (targetScrollLeft: number) => {
    let bestIdx = MIDDLE_SET * ITEM_COUNT + 1;
    let bestDist = Infinity;
    for (let i = 1; i < LOOP_ITEMS.length - 1; i++) {
      const dist = Math.abs(getCenteredScrollLeft(i) - targetScrollLeft);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  // Lift Archive slightly on initial load at top of page, then settle back to natural position on scroll
  useEffect(() => {
    let rafId = 0;

    const checkTop = () => {
      setIsAtTop(window.scrollY <= 16);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(checkTop);
    };

    checkTop();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Preload alternate (front/back) garment views so tap-to-flip swaps instantaneously
  useEffect(() => {
    ARCHIVE_ITEMS.forEach((item) => {
      const img = new Image();
      img.src = item.alternateImage;
    });
  }, []);

  // Start centered on middle set's Card Edition Long Sleeve (virtualIndex = 7)
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const init = () => {
      measureLoop();
      const startLeft = getCenteredScrollLeft(MIDDLE_SET * ITEM_COUNT + 1);
      isAdjustingRef.current = true;
      const prevSnap = list.style.scrollSnapType;
      list.style.scrollSnapType = 'none';
      list.scrollLeft = startLeft;
      void list.offsetLeft;
      list.style.scrollSnapType = prevSnap;
      requestAnimationFrame(() => {
        isAdjustingRef.current = false;
      });
    };

    const raf = requestAnimationFrame(init);
    const ro = new ResizeObserver(measureLoop);
    ro.observe(list);
    window.addEventListener('resize', measureLoop, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', measureLoop);
      clearWindowListeners();
      if (normalizeTimerRef.current !== null) {
        window.clearTimeout(normalizeTimerRef.current);
      }
      if (clearSuppressTimerRef.current !== null) {
        window.clearTimeout(clearSuppressTimerRef.current);
      }
    };
  }, []);

  const handleListScroll = () => {
    if (isAdjustingRef.current || dragRef.current.dragging) return;
    const list = listRef.current;
    const cycleW = cycleWidthRef.current;
    if (!list || cycleW <= 0) return;

    // Immediate wrap if user flicks far toward either outer set (sets 0 or 4)
    const hardMin = homeCenterStartRef.current - cycleW;
    const hardMax = homeCenterStartRef.current + cycleW * 2;
    const minSafe = homeCenterStartRef.current - cycleW * 0.5;
    const maxSafe = homeCenterStartRef.current + cycleW * 1.5;

    if (list.scrollLeft < hardMin) {
      const steps = Math.ceil((minSafe - list.scrollLeft) / cycleW);
      silentShiftScroll(steps * cycleW);
      return;
    }
    if (list.scrollLeft > hardMax) {
      const steps = Math.ceil((list.scrollLeft - maxSafe) / cycleW);
      silentShiftScroll(-steps * cycleW);
      return;
    }

    // Re-center silently into the middle set once scrolling settles
    scheduleSettle(160);
  };

  const handleCardClick = (id: string, virtualIndex: number) => {
    const list = listRef.current;
    if (list) {
      list.scrollTo({
        left: getCenteredScrollLeft(virtualIndex),
        behavior: 'smooth',
      });
      scheduleSettle(220);
    }

    if (id !== selectedId) {
      setSelectedId(id);
    }
    setFlippedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const finishDrag = (pointerId?: number) => {
    if (!dragRef.current.active) return;
    if (pointerId !== undefined && dragRef.current.pointerId !== pointerId) {
      return;
    }

    const wasDragging = dragRef.current.dragging;
    const activePointerId = dragRef.current.pointerId;
    const lastTime = dragRef.current.lastTime;
    const rawVelocity = dragRef.current.velocity;

    dragRef.current.active = false;
    dragRef.current.dragging = false;
    dragRef.current.pointerId = -1;
    clearWindowListeners();

    const el = listRef.current;
    if (!el) {
      if (wasDragging) setIsDragging(false);
      return;
    }

    if (wasDragging) {
      setIsDragging(false);
      try {
        if (el.hasPointerCapture(activePointerId)) {
          el.releasePointerCapture(activePointerId);
        }
      } catch {
        // ignore if capture already released
      }

      // Clear click suppression right after the current pointerup/click task
      if (clearSuppressTimerRef.current !== null) {
        window.clearTimeout(clearSuppressTimerRef.current);
      }
      clearSuppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
        clearSuppressTimerRef.current = null;
      }, 0);

      // Re-center silently into the middle set before smoothly snapping to nearest card
      recenterForThrow();

      const age = performance.now() - lastTime;
      const velocity = age > 80 ? 0 : rawVelocity;
      const throwDelta = Math.max(-392, Math.min(392, -velocity * 140));
      const nearestIndex = findNearestCardIndex(el.scrollLeft + throwDelta);
      const targetLeft = getCenteredScrollLeft(nearestIndex);

      if (Math.abs(el.scrollLeft - targetLeft) < 1) {
        el.scrollLeft = targetLeft;
        el.style.scrollSnapType = '';
        normalizeIntoMiddleSet();
      } else {
        el.scrollTo({
          left: targetLeft,
          behavior: 'smooth',
        });
        scheduleSettle(220);
      }
    } else if (el.style.scrollSnapType === 'none') {
      scheduleSettle(160);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const el = listRef.current;
    if (!el) return;

    measureLoop();
    if (el.style.scrollSnapType === 'none') {
      // Catch any in-flight smooth snap right under the cursor
      el.scrollLeft = el.scrollLeft;
    }
    suppressClickRef.current = false;
    const now = performance.now();
    dragRef.current = {
      active: true,
      dragging: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      lastX: e.clientX,
      lastTime: now,
      velocity: 0,
    };

    clearWindowListeners();
    const onWindowEnd = (ev: PointerEvent) => {
      if (ev.pointerId === dragRef.current.pointerId) {
        finishDrag(ev.pointerId);
      }
    };
    const onWindowBlur = () => {
      finishDrag(dragRef.current.pointerId);
    };
    window.addEventListener('pointerup', onWindowEnd);
    window.addEventListener('pointercancel', onWindowEnd);
    window.addEventListener('blur', onWindowBlur);
    windowCleanupRef.current = () => {
      window.removeEventListener('pointerup', onWindowEnd);
      window.removeEventListener('pointercancel', onWindowEnd);
      window.removeEventListener('blur', onWindowBlur);
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || e.pointerId !== dragRef.current.pointerId) {
      return;
    }
    if ((e.buttons & 1) === 0) {
      finishDrag(e.pointerId);
      return;
    }

    const el = listRef.current;
    if (!el) return;

    const dx = e.clientX - dragRef.current.startX;
    if (!dragRef.current.dragging) {
      if (Math.abs(dx) <= 5) return;

      dragRef.current.dragging = true;
      suppressClickRef.current = true;
      setIsDragging(true);

      if (normalizeTimerRef.current !== null) {
        window.clearTimeout(normalizeTimerRef.current);
        normalizeTimerRef.current = null;
      }

      // Disable mandatory scroll-snap while dragging so browser never fights scrollLeft updates
      el.style.scrollSnapType = 'none';
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture is unavailable
      }
    }

    const now = performance.now();
    const dt = now - dragRef.current.lastTime;
    if (dt > 0) {
      const instantVelocity = (e.clientX - dragRef.current.lastX) / dt;
      dragRef.current.velocity =
        dragRef.current.velocity * 0.65 + instantVelocity * 0.35;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastTime = now;
    }

    let nextScrollLeft = dragRef.current.startScrollLeft - dx;
    const cycleW = cycleWidthRef.current;
    if (cycleW > 0) {
      const hardMin = homeCenterStartRef.current - cycleW;
      const hardMax = homeCenterStartRef.current + cycleW * 2;
      const minSafe = homeCenterStartRef.current - cycleW * 0.5;
      const maxSafe = homeCenterStartRef.current + cycleW * 1.5;

      if (nextScrollLeft < hardMin) {
        const steps = Math.ceil((minSafe - nextScrollLeft) / cycleW);
        const shift = steps * cycleW;
        nextScrollLeft += shift;
        dragRef.current.startScrollLeft += shift;
      } else if (nextScrollLeft > hardMax) {
        const steps = Math.ceil((nextScrollLeft - maxSafe) / cycleW);
        const shift = -steps * cycleW;
        nextScrollLeft += shift;
        dragRef.current.startScrollLeft += shift;
      }
    }

    el.scrollLeft = nextScrollLeft;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    finishDrag(e.pointerId);
  };

  const handleListClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <section
      id="archive"
      aria-labelledby="archive-heading"
      className="w-full bg-white pt-[61px] pb-[8px] scroll-mt-[114px]"
    >
      <div
        className={`transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isAtTop ? '-translate-y-[48px]' : 'translate-y-0'
        }`}
      >
      <Reveal delay={0}>
        <h2
          id="archive-heading"
          className="font-sf mb-[22px] text-center text-[20px] font-medium tracking-[0.06em] text-black"
        >
          ARCHIVE
        </h2>
      </Reveal>

      {/* Top: Infinite Looping, Center-Aligned Swipeable Archive Product List */}
      <Reveal delay={80}>
        <div
          ref={listRef}
          onScroll={handleListScroll}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onLostPointerCapture={handlePointerUp}
          onClickCapture={handleListClickCapture}
          onDragStart={(e) => e.preventDefault()}
          className={`no-scrollbar relative flex w-full flex-nowrap items-start gap-[12px] overflow-x-auto overflow-y-hidden px-[12px] select-none touch-manipulation snap-x snap-mandatory ${
            isDragging ? 'cursor-grabbing [&_*]:cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {LOOP_ITEMS.map(({ item, virtualIndex }) => {
            const isActive = item.id === selectedId;
            const isFlipped = Boolean(flippedMap[item.id]);
            const displaySrc = isFlipped ? item.alternateImage : item.image;

            return (
              <button
                key={virtualIndex}
                ref={(el) => {
                  cardRefs.current[virtualIndex] = el;
                }}
                type="button"
                onClick={() => handleCardClick(item.id, virtualIndex)}
                aria-pressed={isActive}
                className="group flex w-[184px] shrink-0 snap-center cursor-pointer flex-col items-center text-center focus:outline-none"
              >
                <div
                  className={`relative flex aspect-[184/198] w-full items-center justify-center overflow-hidden bg-[#f2f2f2] p-3 transition-all duration-200 ${
                    isActive
                      ? 'ring-1 ring-inset ring-black/45'
                      : 'ring-1 ring-inset ring-transparent hover:ring-black/15'
                  }`}
                >
                  <img
                    src={displaySrc}
                    alt={item.name}
                    className={`h-full w-full object-contain transition-transform duration-300 select-none pointer-events-none ${
                      isActive ? 'scale-[1.03]' : 'group-hover:scale-[1.03]'
                    }`}
                    draggable={false}
                  />
                </div>

                <span className="font-sf mt-[10px] text-[14px] leading-[1.25] font-medium tracking-[-0.01em] text-black">
                  {item.name}
                </span>
                <span className="font-sf mt-[3px] text-[12px] leading-[1.2] font-normal tracking-[0.06em] text-[#787878]">
                  {item.status}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Bottom: Large 2D Garment Preview Stage (also tap-to-flip front/back) */}
      <div className="mt-[28px]">
        <button
          type="button"
          onClick={() =>
            setFlippedMap((prev) => ({
              ...prev,
              [selectedItem.id]: !prev[selectedItem.id],
            }))
          }
          aria-label={`${selectedItem.name} ${isSelectedFlipped ? 'main view' : 'alternate view'}`}
          className="relative flex aspect-[402/360] w-full cursor-pointer items-center justify-center overflow-hidden bg-[#f2f2f2] px-6 py-6 focus:outline-none"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.img
              key={selectedItem.id}
              src={activeStageImage}
              alt={selectedItem.name}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full max-w-[340px] object-contain select-none"
              draggable={false}
            />
          </AnimatePresence>
        </button>
      </div>

      {/* Collapsible Size Chart (hidden by default, click to expand) */}
      <div className="mt-[20px] px-[24px]">
        <div className="w-full border-y border-black/15">
          <button
            type="button"
            onClick={() => setSizeChartOpen((prev) => !prev)}
            aria-expanded={sizeChartOpen}
            aria-controls="archive-size-chart"
            className="flex w-full cursor-pointer items-center justify-between py-[13px] text-left focus:outline-none"
          >
            <span className="font-sf text-[14px] font-medium tracking-[0.06em] text-black">
              SIZE CHART
            </span>
            <span
              aria-hidden="true"
              className="relative flex h-[12px] w-[12px] items-center justify-center"
            >
              <span className="block h-[1.25px] w-full bg-black" />
              {!sizeChartOpen && (
                <span className="absolute block h-full w-[1.25px] bg-black" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {sizeChartOpen && (
              <motion.div
                id="archive-size-chart"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="pb-[14px]">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-black/10">
                        <th className="font-sf py-[12px] text-left text-[10px] font-medium tracking-[0.08em] text-[#787878]">
                          SIZE
                        </th>
                        <th className="font-sf py-[12px] text-center text-[10px] font-medium tracking-[0.08em] text-[#787878]">
                          WIDTH (CM)
                        </th>
                        <th className="font-sf py-[12px] text-right text-[10px] font-medium tracking-[0.08em] text-[#787878]">
                          HEIGHT (CM)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {SIZE_CHART_ROWS.map((row, idx) => (
                        <tr
                          key={row.size}
                          className={
                            idx < SIZE_CHART_ROWS.length - 1
                              ? 'border-b border-black/[0.06]'
                              : ''
                          }
                        >
                          <td className="font-sf py-[12px] text-left text-[12px] font-medium text-black">
                            {row.size}
                          </td>
                          <td className="font-sf py-[12px] text-center text-[12px] font-normal tabular-nums text-[#222222]">
                            {row.width}
                          </td>
                          <td className="font-sf py-[12px] text-right text-[12px] font-normal tabular-nums text-[#222222]">
                            {row.height}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </div>
    </section>
  );
}
