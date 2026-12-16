import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export function AboutSection() {
  const [cardCount, setCardCount] = useState<1 | 2 | 3>(1);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCardClick = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (cardCount === 1) {
      // Single click: fan out to 2 cards immediately, pause briefly, then fan to 3
      setCardCount(2);
      timerRef.current = window.setTimeout(() => {
        setCardCount(3);
        timerRef.current = null;
      }, 260);
    } else {
      setCardCount(1);
    }
  };

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="w-full bg-white px-[22px] pt-[72px] pb-[72px] scroll-mt-[68px]"
    >
      {/* Centered Brand Lockup */}
      <div className="mb-[28px] flex items-center justify-center gap-[10px]">
        <img
          src="/images/logo-star-g.png"
          alt="Giorno emblem"
          className="h-[22px] w-auto object-contain select-none"
          draggable={false}
        />
        <h2
          id="about-heading"
          className="font-sf text-[16px] font-bold tracking-[0.06em] text-black"
        >
          GIORNO.CLO
        </h2>
      </div>

      {/* First Editorial Paragraph */}
      <p className="font-sf text-[13.5px] leading-[1.55] font-normal tracking-[-0.005em] text-[#111111]">
        Giorno is an independent local clothing label shaped by retro nostalgia,
        bold graphic storytelling, and deliberate scarcity. From pixelated
        handheld screens to vintage playing cards, every piece begins as
        original artwork before it ever meets heavyweight cotton.
      </p>

      {/* Split Row: Original Text & Card Proportions (fanned cards cleanly overlay text) */}
      <div className="mt-[28px] grid grid-cols-[1.12fr_0.88fr] items-start gap-[18px]">
        <p className="font-sf relative z-0 text-[13.5px] leading-[1.55] font-normal tracking-[-0.005em] text-[#111111]">
          Every Giorno graphic release is produced in a single limited run. No
          reprints, no second waves, ensuring each archived piece holds lasting
          cultural value for everyone who owns it.
        </p>

        <div className="relative z-10 flex justify-end">
          <button
            type="button"
            onClick={handleCardClick}
            aria-label={`Giorno Joker card deck (${cardCount} of 3)`}
            className="relative w-full max-w-[156px] cursor-pointer focus:outline-none"
          >
            {/* Card 3 (backmost, -20deg; no overflow-hidden clip mask to keep text razor sharp) */}
            <motion.div
              initial={false}
              animate={{
                rotate: cardCount === 3 ? -20 : cardCount === 2 ? -10 : 0,
                x: cardCount === 3 ? -12 : cardCount === 2 ? -6 : 0,
                y: cardCount === 3 ? 16 : cardCount === 2 ? 8 : 0,
                opacity: cardCount === 3 ? 1 : 0,
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              style={{
                transformOrigin: '38% 92%',
                backfaceVisibility: 'hidden',
              }}
              className="pointer-events-none absolute inset-0 z-10 rounded-[6px] bg-white shadow-[0_1px_5px_rgba(0,0,0,0.14)]"
            >
              <img
                src="/images/joker-card.webp"
                alt=""
                aria-hidden="true"
                className="block h-auto w-full rounded-[6px] object-cover select-none"
                draggable={false}
              />
            </motion.div>

            {/* Card 2 (middle, -10deg) */}
            <motion.div
              initial={false}
              animate={{
                rotate: cardCount >= 2 ? -10 : 0,
                x: cardCount >= 2 ? -6 : 0,
                y: cardCount >= 2 ? 8 : 0,
                opacity: cardCount >= 2 ? 1 : 0,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              style={{
                transformOrigin: '38% 92%',
                backfaceVisibility: 'hidden',
              }}
              className="pointer-events-none absolute inset-0 z-20 rounded-[6px] bg-white shadow-[0_1px_5px_rgba(0,0,0,0.14)]"
            >
              <img
                src="/images/joker-card.webp"
                alt=""
                aria-hidden="true"
                className="block h-auto w-full rounded-[6px] object-cover select-none"
                draggable={false}
              />
            </motion.div>

            {/* Card 1 (top upright card — no scale transform on click so it stays 100% razor sharp) */}
            <div className="relative z-30 rounded-[6px] bg-white shadow-[0_2px_6px_rgba(0,0,0,0.16)]">
              <img
                src="/images/joker-card.webp"
                alt="Giorno Joker card"
                loading="lazy"
                decoding="async"
                className="block h-auto w-full rounded-[6px] object-cover select-none"
                draggable={false}
              />
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
