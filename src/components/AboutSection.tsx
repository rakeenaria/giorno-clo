import { useEffect, useRef, useState } from 'react';
import { Reveal } from './Reveal';

const TOTAL_CARDS = 5;
const STEP_DEG = 10;
const SPREAD_STEP_MS = 20;
const CARD_INDICES_BACK_TO_FRONT = [4, 3, 2, 1, 0] as const;

interface AboutSectionProps {
  slideFinished?: boolean;
}

export function AboutSection({ slideFinished = false }: AboutSectionProps) {
  const [cardCount, setCardCount] = useState<number>(TOTAL_CARDS);
  const timersRef = useRef<number[]>([]);
  const prevSlideFinishedRef = useRef(slideFinished);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (prevSlideFinishedRef.current !== slideFinished) {
      prevSlideFinishedRef.current = slideFinished;
      clearTimers();
      setCardCount(slideFinished ? 1 : TOTAL_CARDS);
    }
  }, [slideFinished]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  const handleCardClick = () => {
    clearTimers();

    if (cardCount === 1) {
      // Deal out 1 by 1 (1 -> 2 -> 3 -> 4 -> 5), tilting right as each card opens to stay balanced
      setCardCount(2);
      for (let step = 3; step <= TOTAL_CARDS; step++) {
        const id = window.setTimeout(() => {
          setCardCount(step);
        }, (step - 2) * SPREAD_STEP_MS);
        timersRef.current.push(id);
      }
    } else {
      setCardCount(1);
    }
  };

  // Symmetrical 10deg-per-card fan centered around 0deg:
  // 1: [0] | 2: [-5, +5] | 3: [-10, 0, +10] | 4: [-15, -5, +5, +15] | 5: [-20, -10, 0, +10, +20]
  const getCardAngle = (cardIdx: number) => {
    if (cardCount <= 1) return 0;
    const effectiveIdx = Math.min(cardIdx, cardCount - 1);
    return ((cardCount - 1) / 2 - effectiveIdx) * STEP_DEG;
  };

  return (
    <section
      aria-label="About Giorno"
      className="w-full bg-white px-[24px] pt-[6px] pb-[76px]"
    >
      {/* First Editorial Paragraph */}
      <Reveal delay={0}>
        <p className="font-sf text-justify text-[13.5px] leading-[1.55] font-normal tracking-[-0.005em] text-[#111111]">
          Giorno is an independent local clothing label shaped by retro nostalgia,
          bold graphic storytelling, and deliberate scarcity. From pixelated
          handheld screens to vintage playing cards, every piece begins as
          original artwork before it ever meets heavyweight cotton.
        </p>
      </Reveal>

      {/* Centered 5-Card Interactive Joker Fan */}
      <Reveal delay={90} className="relative z-10 mt-[38px]">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleCardClick}
            aria-label={`Giorno Joker card deck (${cardCount} of ${TOTAL_CARDS})`}
            className="relative w-full max-w-[174px] cursor-pointer focus:outline-none"
          >
            {/* Invisible sizing placeholder keeps button layout steady while top card rotates */}
            <img
              src="/images/joker-card.webp"
              alt=""
              aria-hidden="true"
              className="invisible block h-auto w-full select-none"
              draggable={false}
            />

            {CARD_INDICES_BACK_TO_FRONT.map((cardIdx) => {
              const isFront = cardIdx === 0;
              const isVisible = cardIdx < cardCount;
              const angle = getCardAngle(cardIdx);
              const transform =
                cardCount === 1 && isFront ? 'none' : `rotate(${angle}deg)`;

              return (
                <div
                  key={cardIdx}
                  style={{
                    transformOrigin: '50% 95%',
                    transform,
                    opacity: isVisible ? 1 : 0,
                    zIndex: (TOTAL_CARDS - cardIdx) * 10,
                  }}
                  className={`pointer-events-none absolute inset-0 rounded-[6px] bg-white ring-1 ring-black/[0.06] transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    cardCount > 1 ? 'duration-200' : 'duration-300'
                  } ${
                    isFront
                      ? 'shadow-[0_2px_4px_rgba(0,0,0,0.18)]'
                      : 'shadow-[0_1px_3px_rgba(0,0,0,0.16)]'
                  }`}
                >
                  <img
                    src="/images/joker-card.webp"
                    alt={isFront ? 'Giorno Joker card' : ''}
                    aria-hidden={isFront ? undefined : true}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full rounded-[6px] object-cover select-none"
                    draggable={false}
                  />
                </div>
              );
            })}
          </button>
        </div>
      </Reveal>

      {/* Second Editorial Paragraph (below the centered card) */}
      <Reveal delay={140} className="relative z-0 mt-[46px]">
        <p className="font-sf text-justify text-[13.5px] leading-[1.55] font-normal tracking-[-0.005em] text-[#111111]">
          Every Giorno graphic release is produced in a single limited run. No
          reprints, no second waves, ensuring each archived piece holds lasting
          value and stay special for everyone who owns it.
        </p>
      </Reveal>
    </section>
  );
}
