import { Fragment, useEffect, useRef, useState } from 'react';

const HERO_TITLE = "WELCOME TO GIORNO'S ARCHIVE VAULT";
const NAVBAR_HEIGHT = 68;
const START_DELAY_MS = 220;
const CHAR_INTERVAL_MS = 52;
const CARET_LINGER_MS = 1050;

interface CharEntry {
  char: string;
  index: number;
}

interface WordGroup {
  chars: CharEntry[];
  hasTrailingSpace: boolean;
}

const WORD_GROUPS: WordGroup[] = (() => {
  const words = HERO_TITLE.split(' ');
  const groups: WordGroup[] = [];
  let cursor = 0;

  words.forEach((word, wordIdx) => {
    const chars: CharEntry[] = Array.from(word).map((char) => ({
      char,
      index: cursor++,
    }));
    const hasTrailingSpace = wordIdx < words.length - 1;
    if (hasTrailingSpace) cursor++;
    groups.push({ chars, hasTrailingSpace });
  });

  return groups;
})();

function TypingCaret({ fading }: { fading: boolean }) {
  return (
    <span aria-hidden="true" className="relative inline-block w-0 align-baseline">
      <span
        className={`absolute -bottom-[2px] left-[1px] inline-block h-[0.94em] w-[2px] bg-white transition-opacity duration-300 ${
          fading ? 'opacity-0' : 'animate-hero-caret'
        }`}
      />
    </span>
  );
}

function HeroMarqueeTrack() {
  return (
    <div className="flex shrink-0 items-center whitespace-nowrap">
      {[0, 1].map((idx) => (
        <span
          key={idx}
          className="font-sf pr-[36px] text-[18px] leading-none font-regular tracking-[-0.02em] text-white"
        >
          {HERO_TITLE}
        </span>
      ))}
    </div>
  );
}

export function HeroWelcomeMarquee({ visible }: { visible: boolean }) {
  return (
    <div className="pointer-events-none sticky top-[67px] z-20 w-full select-none">
      <div
        aria-hidden={!visible}
        className={`w-full overflow-hidden bg-black pt-[15px] pb-[14px] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible
            ? 'translate-y-0 opacity-100'
            : '-translate-y-[6px] opacity-0'
        }`}
      >
        <div className="animate-hero-marquee flex w-max">
          <HeroMarqueeTrack />
          <HeroMarqueeTrack />
        </div>
      </div>
    </div>
  );
}

interface HeroProps {
  onWelcomePassedChange?: (passed: boolean) => void;
}

export function Hero({ onWelcomePassedChange }: HeroProps) {
  const [typedCount, setTypedCount] = useState(0);
  const [caretFading, setCaretFading] = useState(false);
  const welcomeRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTypedCount(HERO_TITLE.length);
      setCaretFading(true);
      return;
    }

    let intervalId: number | null = null;
    let fadeTimerId: number | null = null;

    const startTimerId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setTypedCount((prev) => {
          const next = prev + 1;
          if (next >= HERO_TITLE.length) {
            if (intervalId !== null) {
              window.clearInterval(intervalId);
              intervalId = null;
            }
            fadeTimerId = window.setTimeout(() => {
              setCaretFading(true);
            }, CARET_LINGER_MS);
            return HERO_TITLE.length;
          }
          return next;
        });
      }, CHAR_INTERVAL_MS);
    }, START_DELAY_MS);

    return () => {
      window.clearTimeout(startTimerId);
      if (intervalId !== null) window.clearInterval(intervalId);
      if (fadeTimerId !== null) window.clearTimeout(fadeTimerId);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;

    const checkWelcomePassed = () => {
      const el = welcomeRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      onWelcomePassedChange?.(rect.bottom <= NAVBAR_HEIGHT);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(checkWelcomePassed);
    };

    checkWelcomePassed();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [onWelcomePassedChange]);

  return (
    <section aria-label="Hero" className="relative z-30 -mt-[68px] w-full bg-black">
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0a0a0a]">
        <img
          src="/images/hero.webp"
          alt="Giorno editorial campaign"
          fetchPriority="high"
          className="h-full w-full object-cover object-center select-none"
          draggable={false}
        />

        <div className="pointer-events-none absolute inset-x-0 top-[124px] flex justify-center px-[28px]">
          <h1
            ref={welcomeRef}
            aria-label={HERO_TITLE}
            className="font-sf max-w-[310px] text-center text-[26px] leading-[1.14] font-regular tracking-[-0.03em] text-white text-balance"
          >
            {WORD_GROUPS.map((group, groupIdx) => {
              const lastCharIndex = group.chars[group.chars.length - 1].index;
              return (
                <Fragment key={groupIdx}>
                  <span className="inline-block whitespace-nowrap">
                    {group.chars.map(({ char, index }) => (
                      <Fragment key={index}>
                        {typedCount === index && (
                          <TypingCaret fading={caretFading} />
                        )}
                        <span
                          aria-hidden="true"
                          className={
                            index < typedCount ? 'opacity-100' : 'opacity-0'
                          }
                        >
                          {char}
                        </span>
                      </Fragment>
                    ))}
                    {typedCount === lastCharIndex + 1 && (
                      <TypingCaret fading={caretFading} />
                    )}
                  </span>
                  {group.hasTrailingSpace ? ' ' : null}
                </Fragment>
              );
            })}
          </h1>
        </div>
      </div>
    </section>
  );
}
