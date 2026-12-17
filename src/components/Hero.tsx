import { Fragment, useEffect, useRef, useState } from 'react';

const HERO_TITLE = "WELCOME TO GIORNO'S ARCHIVE VAULT";
const HERO_MARQUEE_ITEMS = [
  HERO_TITLE,
  'TAP ANY PIECE TO FLIP FRONT & BACK',
] as const;
const NAVBAR_HEIGHT = 68;
const BASE_SLOT_STEPS = 6;
const WORD_EXTRA_STEPS = 4;
const BASE_SLOT_DURATION_MS = 680;
const WORD_DURATION_STEP_MS = 420;
const ALPHA_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const PUNCT_POOL = "'.:!|";

interface CharEntry {
  char: string;
  index: number;
  reel: string[];
}

interface WordGroup {
  chars: CharEntry[];
  steps: number;
  durationMs: number;
  hasTrailingSpace: boolean;
}

function buildReel(target: string, seqIdx: number, steps: number): string[] {
  const pool = ALPHA_POOL.includes(target) ? ALPHA_POOL : PUNCT_POOL;
  const reel: string[] = [target];
  let seed = (seqIdx + 1) * 17 + target.charCodeAt(0) * 13;

  for (let s = 1; s <= steps; s++) {
    seed = (seed * 31 + 7 + s * 11) % 997;
    let pick = pool[seed % pool.length];
    if (pick === reel[s - 1]) {
      pick = pool[(seed + 1) % pool.length];
    }
    reel.push(pick);
  }

  return reel;
}

const WORD_GROUPS: WordGroup[] = (() => {
  const words = HERO_TITLE.split(' ');
  const groups: WordGroup[] = [];
  let cursor = 0;
  let seqIdx = 0;

  words.forEach((word, wordIdx) => {
    const steps = BASE_SLOT_STEPS + wordIdx * WORD_EXTRA_STEPS;
    const durationMs = BASE_SLOT_DURATION_MS + wordIdx * WORD_DURATION_STEP_MS;
    const chars: CharEntry[] = Array.from(word).map((char) => {
      const entry: CharEntry = {
        char,
        index: cursor++,
        reel: buildReel(char, seqIdx, steps),
      };
      seqIdx++;
      return entry;
    });
    const hasTrailingSpace = wordIdx < words.length - 1;
    if (hasTrailingSpace) cursor++;
    groups.push({ chars, steps, durationMs, hasTrailingSpace });
  });

  return groups;
})();

function HeroMarqueeTrack() {
  return (
    <div className="flex shrink-0 items-center whitespace-nowrap">
      {HERO_MARQUEE_ITEMS.map((text, idx) => (
        <span
          key={idx}
          className="font-sf inline-flex items-center text-[14px] leading-none font-regular tracking-[-0.02em] text-white"
        >
          <span>{text}</span>
          <span
            aria-hidden="true"
            className="px-[22px] text-[13px] leading-none text-white/85"
          >
            ✦
          </span>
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
  const [settled, setSettled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const welcomeRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
      setSettled(true);
      return;
    }

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setSettled(true);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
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
            className={`font-sf max-w-[310px] text-center text-[26px] leading-[1.14] font-regular tracking-[-0.03em] text-white text-balance transition-opacity duration-200 ${
              settled ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {WORD_GROUPS.map((group, groupIdx) => (
              <Fragment key={groupIdx}>
                <span className="inline-block whitespace-nowrap">
                  {group.chars.map(({ char, index, reel }) => {
                    const startOffsetPct = (group.steps / reel.length) * 100;
                    return (
                      <span
                        key={index}
                        aria-hidden="true"
                        className="relative inline-block h-[1.14em] overflow-hidden align-top leading-[1.14em]"
                      >
                        <span className="invisible">{char}</span>
                        <span
                          className="absolute inset-x-0 top-0 flex flex-col items-center will-change-transform"
                          style={{
                            transform: settled
                              ? 'translate3d(0, 0%, 0)'
                              : `translate3d(0, -${startOffsetPct}%, 0)`,
                            transitionProperty: 'transform',
                            transitionDuration:
                              settled && !reducedMotion
                                ? `${group.durationMs}ms`
                                : '0ms',
                            transitionTimingFunction:
                              'cubic-bezier(0.16, 1.06, 0.3, 1)',
                          }}
                        >
                          {reel.map((glyph, glyphIdx) => (
                            <span
                              key={glyphIdx}
                              className="block h-[1.14em] leading-[1.14em]"
                            >
                              {glyph}
                            </span>
                          ))}
                        </span>
                      </span>
                    );
                  })}
                </span>
                {group.hasTrailingSpace ? ' ' : null}
              </Fragment>
            ))}
          </h1>
        </div>
      </div>
    </section>
  );
}
