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

export function ArchiveSection() {
  const [selectedId, setSelectedId] = useState<string>(ARCHIVE_ITEMS[1].id);
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({});
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const selectedItem =
    ARCHIVE_ITEMS.find((item) => item.id === selectedId) ?? ARCHIVE_ITEMS[1];
  const isSelectedFlipped = Boolean(flippedMap[selectedItem.id]);
  const activeStageImage = isSelectedFlipped
    ? selectedItem.alternateImage
    : selectedItem.image;

  const listRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cycleWidthRef = useRef(0);
  const homeCenterStartRef = useRef(0);
  const normalizeTimerRef = useRef<number | null>(null);
  const isAdjustingRef = useRef(false);

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });

  const getCenteredScrollLeft = (virtualIndex: number) => {
    const list = listRef.current;
    const card = cardRefs.current[virtualIndex];
    if (!list || !card) return 0;
    return card.offsetLeft + card.offsetWidth / 2 - list.clientWidth / 2;
  };

  const measureLoop = () => {
    const c0 = cardRefs.current[0];
    const cNextSet = cardRefs.current[ITEM_COUNT];
    if (!c0 || !cNextSet) return;
    cycleWidthRef.current = cNextSet.offsetLeft - c0.offsetLeft;
    homeCenterStartRef.current = getCenteredScrollLeft(MIDDLE_SET * ITEM_COUNT);
  };

  const silentShiftScroll = (delta: number) => {
    const list = listRef.current;
    if (!list || delta === 0) return;
    isAdjustingRef.current = true;
    const prevSnap = list.style.scrollSnapType;
    list.style.scrollSnapType = 'none';
    list.scrollLeft += delta;
    // Force layout flush before re-enabling snap so browser does not animate the jump
    void list.offsetLeft;
    list.style.scrollSnapType = prevSnap;
    requestAnimationFrame(() => {
      isAdjustingRef.current = false;
    });
  };

  const normalizeIntoMiddleSet = () => {
    const list = listRef.current;
    const cycleW = cycleWidthRef.current;
    if (!list || cycleW <= 0) return;

    const minSafe = homeCenterStartRef.current - cycleW * 0.5;
    const maxSafe = homeCenterStartRef.current + cycleW * 1.5;

    if (list.scrollLeft < minSafe) {
      const steps = Math.ceil((minSafe - list.scrollLeft) / cycleW);
      silentShiftScroll(steps * cycleW);
    } else if (list.scrollLeft > maxSafe) {
      const steps = Math.ceil((list.scrollLeft - maxSafe) / cycleW);
      silentShiftScroll(-steps * cycleW);
    }
  };

  // Preload alternate (front/back) garment views so tap-to-flip swaps instantaneously
  useEffect(() => {
    ARCHIVE_ITEMS.forEach((item) => {
      const img = new Image();
      img.src = item.alternateImage;
    });
  }, []);

  // Start centered on middle set's Card Edition Long Sleeve (virtualIndex = 7)
  useEffect(() => {
    const init = () => {
      measureLoop();
      const list = listRef.current;
      if (!list) return;
      const startLeft = getCenteredScrollLeft(MIDDLE_SET * ITEM_COUNT + 1);
      list.scrollTo({ left: startLeft, behavior: 'instant' as ScrollBehavior });
    };

    const raf = requestAnimationFrame(init);
    window.addEventListener('resize', measureLoop, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measureLoop);
      if (normalizeTimerRef.current !== null) {
        window.clearTimeout(normalizeTimerRef.current);
      }
    };
  }, []);

  const handleListScroll = () => {
    if (isAdjustingRef.current) return;
    const list = listRef.current;
    const cycleW = cycleWidthRef.current;
    if (!list || cycleW <= 0) return;

    // Immediate wrap if user flicks far toward either outer set (sets 0 or 4)
    const hardMin = homeCenterStartRef.current - cycleW * 1.25;
    const hardMax = homeCenterStartRef.current + cycleW * 2.25;
    if (list.scrollLeft < hardMin) {
      silentShiftScroll(cycleW * 2);
      return;
    }
    if (list.scrollLeft > hardMax) {
      silentShiftScroll(-cycleW * 2);
      return;
    }

    // Re-center silently into the middle set once scrolling settles
    if (normalizeTimerRef.current !== null) {
      window.clearTimeout(normalizeTimerRef.current);
    }
    normalizeTimerRef.current = window.setTimeout(() => {
      normalizeIntoMiddleSet();
      normalizeTimerRef.current = null;
    }, 160);
  };

  const handleCardClick = (id: string, virtualIndex: number) => {
    const list = listRef.current;
    if (list) {
      list.scrollTo({
        left: getCenteredScrollLeft(virtualIndex),
        behavior: 'smooth',
      });
    }

    if (id === selectedId) {
      setFlippedMap((prev) => ({ ...prev, [id]: !prev[id] }));
    } else {
      setSelectedId(id);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = listRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const el = listRef.current;
    if (!el) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 5) {
      dragRef.current.moved = true;
    }
    el.scrollLeft = dragRef.current.startScrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <section
      id="archive"
      aria-labelledby="archive-heading"
      className="w-full bg-white pt-[108px] pb-[8px] scroll-mt-[68px]"
    >
      <Reveal delay={0}>
        <h2
          id="archive-heading"
          className="font-sf mb-[22px] text-center text-[17px] font-medium tracking-[0.06em] text-black"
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
          onPointerLeave={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="no-scrollbar flex w-full cursor-grab flex-nowrap items-start gap-[12px] overflow-x-auto px-[12px] active:cursor-grabbing touch-pan-x snap-x snap-mandatory"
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
                onClick={() => {
                  if (dragRef.current.moved) {
                    dragRef.current.moved = false;
                    return;
                  }
                  handleCardClick(item.id, virtualIndex);
                }}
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

                <span className="font-sf mt-[10px] text-[13px] leading-[1.25] font-medium tracking-[-0.01em] text-black">
                  {item.name}
                </span>
                <span className="font-sf mt-[3px] text-[10px] leading-[1.2] font-normal tracking-[0.06em] text-[#787878]">
                  {item.status}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* Bottom: Large 2D Garment Preview Stage (also tap-to-flip front/back) */}
      <Reveal delay={140} className="mt-[28px]">
        <button
          type="button"
          onClick={() =>
            setFlippedMap((prev) => ({
              ...prev,
              [selectedItem.id]: !prev[selectedItem.id],
            }))
          }
          aria-label={`${selectedItem.name} ${isSelectedFlipped ? 'alternate view' : 'main view'}`}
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
      </Reveal>

      {/* Collapsible Size Chart (hidden by default, click to expand) */}
      <Reveal delay={180} className="mt-[20px] px-[22px]">
        <div className="w-full border-y border-black/15">
          <button
            type="button"
            onClick={() => setSizeChartOpen((prev) => !prev)}
            aria-expanded={sizeChartOpen}
            aria-controls="archive-size-chart"
            className="flex w-full cursor-pointer items-center justify-between py-[13px] text-left focus:outline-none"
          >
            <span className="font-sf text-[11.5px] font-medium tracking-[0.06em] text-black">
              SIZE CHART
            </span>
            <span
              aria-hidden="true"
              className="relative flex h-[12px] w-[12px] items-center justify-center"
            >
              <span className="block h-[1.25px] w-full bg-black" />
              <span
                className={`absolute block h-full w-[1.25px] bg-black transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  sizeChartOpen ? 'rotate-90 scale-y-0' : 'rotate-0 scale-y-100'
                }`}
              />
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
                        <th className="font-sf py-[8px] text-left text-[10px] font-medium tracking-[0.08em] text-[#787878]">
                          SIZE
                        </th>
                        <th className="font-sf py-[8px] text-center text-[10px] font-medium tracking-[0.08em] text-[#787878]">
                          WIDTH (CM)
                        </th>
                        <th className="font-sf py-[8px] text-right text-[10px] font-medium tracking-[0.08em] text-[#787878]">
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
                          <td className="font-sf py-[9px] text-left text-[12px] font-medium text-black">
                            {row.size}
                          </td>
                          <td className="font-sf py-[9px] text-center text-[12px] font-normal tabular-nums text-[#222222]">
                            {row.width}
                          </td>
                          <td className="font-sf py-[9px] text-right text-[12px] font-normal tabular-nums text-[#222222]">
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
      </Reveal>
    </section>
  );
}
