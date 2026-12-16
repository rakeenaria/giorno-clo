import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ARCHIVE_ITEMS } from '../data/catalog';

export function ArchiveSection() {
  const [selectedId, setSelectedId] = useState<string>(ARCHIVE_ITEMS[1].id);
  const [flippedMap, setFlippedMap] = useState<Record<string, boolean>>({});
  const selectedItem =
    ARCHIVE_ITEMS.find((item) => item.id === selectedId) ?? ARCHIVE_ITEMS[1];
  const isSelectedFlipped = Boolean(flippedMap[selectedItem.id]);
  const activeStageImage = isSelectedFlipped
    ? selectedItem.alternateImage
    : selectedItem.image;

  const listRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
  });

  const centerCard = (id: string, behavior: ScrollBehavior) => {
    const list = listRef.current;
    const card = cardRefs.current[id];
    if (!list || !card) return;
    const targetLeft =
      card.offsetLeft + card.offsetWidth / 2 - list.clientWidth / 2;
    list.scrollTo({
      left: Math.max(0, targetLeft),
      behavior,
    });
  };

  // Start centered on the default middle item (Card Edition Long Sleeve)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      centerCard(ARCHIVE_ITEMS[1].id, 'instant' as ScrollBehavior);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleCardClick = (id: string) => {
    if (id === selectedId) {
      // Clicking the active item toggles front <-> back
      setFlippedMap((prev) => ({ ...prev, [id]: !prev[id] }));
    } else {
      setSelectedId(id);
      centerCard(id, 'smooth');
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
      <h2
        id="archive-heading"
        className="font-sf mb-[22px] text-center text-[17px] font-medium tracking-[0.06em] text-black"
      >
        ARCHIVE
      </h2>

      {/* Top: Center-Aligned Horizontally Swipeable 3-Item Archive Product List */}
      <div
        ref={listRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="no-scrollbar flex w-full cursor-grab flex-nowrap items-start gap-[12px] overflow-x-auto px-[calc(50%-92px)] active:cursor-grabbing touch-pan-x snap-x snap-mandatory"
      >
        {ARCHIVE_ITEMS.map((item) => {
          const isActive = item.id === selectedId;
          const isFlipped = Boolean(flippedMap[item.id]);
          const displaySrc = isFlipped ? item.alternateImage : item.image;

          return (
            <button
              key={item.id}
              ref={(el) => {
                cardRefs.current[item.id] = el;
              }}
              type="button"
              onClick={() => {
                if (dragRef.current.moved) {
                  dragRef.current.moved = false;
                  return;
                }
                handleCardClick(item.id);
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

      {/* Bottom: Large 2D Garment Preview Stage (also tap-to-flip front/back) */}
      <button
        type="button"
        onClick={() =>
          setFlippedMap((prev) => ({
            ...prev,
            [selectedItem.id]: !prev[selectedItem.id],
          }))
        }
        aria-label={`${selectedItem.name} ${isSelectedFlipped ? 'alternate view' : 'main view'}`}
        className="relative mt-[28px] flex aspect-[402/360] w-full cursor-pointer items-center justify-center overflow-hidden bg-[#f2f2f2] px-6 py-6 focus:outline-none"
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={`${selectedItem.id}-${isSelectedFlipped ? 'alt' : 'main'}`}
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
    </section>
  );
}
