import { Fragment, useEffect, useState } from 'react';

const HERO_TITLE = "Welcome to Giorno's Archived Vault";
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

export function Hero() {
  const [typedCount, setTypedCount] = useState(0);
  const [caretFading, setCaretFading] = useState(false);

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

  return (
    <section aria-label="Hero" className="w-full bg-black">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0a0a0a]">
        <img
          src="/images/hero.webp"
          alt="Giorno editorial campaign"
          fetchPriority="high"
          className="h-full w-full object-cover object-center select-none"
          draggable={false}
        />

        <div className="pointer-events-none absolute inset-x-0 top-[56px] flex justify-center px-[28px]">
          <h1
            aria-label={HERO_TITLE}
            className="font-sf max-w-[310px] text-center text-[26px] leading-[1.14] font-bold tracking-[-0.03em] text-white text-balance"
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
