import type { MouseEvent } from 'react';
import { ARCHIVE_ITEMS } from '../data/catalog';
import { Reveal } from './Reveal';

const NAVBAR_HEIGHT = 68;

function scrollToSection(sectionId: 'archive' | 'about') {
  const target = document.getElementById(sectionId);
  if (!target) return;

  const runway = target.closest<HTMLElement>('[data-sticky-runway]');
  const sticky = target.closest<HTMLElement>('[data-sticky-content]');

  let targetY: number;

  if (runway && sticky) {
    const runwayDocTop = runway.getBoundingClientRect().top + window.scrollY;
    const offsetInsideSticky =
      target.getBoundingClientRect().top - sticky.getBoundingClientRect().top;

    if (sectionId === 'about') {
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
      const pinStartY = runwayDocTop - stickyTop;
      const naturalY = runwayDocTop + offsetInsideSticky - NAVBAR_HEIGHT;
      targetY = Math.min(naturalY, pinStartY);
    } else {
      targetY = runwayDocTop + offsetInsideSticky - NAVBAR_HEIGHT;
    }
  } else {
    const scrollMarginTop =
      parseFloat(getComputedStyle(target).scrollMarginTop) || NAVBAR_HEIGHT;
    targetY =
      target.getBoundingClientRect().top + window.scrollY - scrollMarginTop;
  }

  window.scrollTo({
    top: Math.max(0, Math.round(targetY)),
    behavior: 'smooth',
  });
}

function WordmarkTrack() {
  return (
    <div className="flex shrink-0 items-start whitespace-nowrap">
      {[0, 1].map((idx) => (
        <div key={idx} className="inline-flex items-start pr-[44px]">
          <span className="font-archivo text-[196px] leading-[0.82] font-black tracking-[-0.045em] text-white">
            GIORNO
          </span>
          <span className="font-archivo ml-[2px] text-[66px] leading-[0.9] font-black text-white">
            ™
          </span>
        </div>
      ))}
    </div>
  );
}

export function Footer() {
  const handleTopClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSectionClick = (
    e: MouseEvent<HTMLAnchorElement>,
    sectionId: 'archive' | 'about'
  ) => {
    e.preventDefault();
    scrollToSection(sectionId);
  };

  return (
    <footer className="w-full overflow-hidden bg-black pb-[env(safe-area-inset-bottom)] text-white">
      {/* Stacked Follow Us (Next Drop) & THE VAULT + INDEX above GIORNO™ */}
      <div className="px-[24px] pt-[54px] pb-[14px]">
        {/* Row 1: Follow Us / Next Drop CTA */}
        <Reveal delay={0} yOffset={24}>
          <div>
            <h2 className="font-jetbrains text-[12px] leading-[1.4] font-medium tracking-[0.04em] text-white">
              WHEN&apos;S THE NEXT DROP?
            </h2>
            <p className="font-jetbrains mt-[10px] text-justify text-[12px] leading-[1.65] font-normal text-white/75">
              Follow our official Instagram for the
              next drop previews and release dates.
            </p>
            <a
              href="https://www.instagram.com/giorno.clo/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-jetbrains mt-[8px] inline-flex w-full items-center justify-between whitespace-nowrap bg-white px-[12px] py-[8px] text-[12px] font-medium tracking-[0.03em] text-black transition-opacity active:opacity-80"
            >
              <span>@GIORNO.CLO</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </Reveal>

        {/* Row 2: THE VAULT & INDEX side-by-side */}
        <Reveal delay={80} yOffset={20}>
          <div className="mt-[32px] grid grid-cols-[1.8fr_1fr] items-start gap-[56px] border-t border-white/15 pt-[24px]">
            <div>
              <h3 className="font-jetbrains text-[12px] leading-[1.4] font-medium tracking-[0.06em] text-white">
                THE VAULT
              </h3>
              <ul className="mt-[10px] flex flex-col gap-[8px]">
                {ARCHIVE_ITEMS.map((item) => (
                  <li key={item.id}>
                    <a
                      href="#archive"
                      onClick={(e) => handleSectionClick(e, 'archive')}
                      className="font-jetbrains block text-[12px] leading-[1.5] font-normal text-white/85 transition-opacity hover:opacity-65 active:opacity-50"
                    >
                      {item.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <nav aria-label="Footer index">
              <h3 className="font-jetbrains text-[12px] leading-[1.4] font-medium tracking-[0.06em] text-white">
                INDEX
              </h3>
              <ul className="mt-[10px] flex flex-col gap-[8px]">
                <li>
                  <a
                    href="#"
                    onClick={handleTopClick}
                    className="font-jetbrains block text-[12px] leading-[1.5] font-normal text-white/85 transition-opacity hover:opacity-65 active:opacity-50"
                  >
                    Home
                  </a>
                </li>
                <li>
                  <a
                    href="#archive"
                    onClick={(e) => handleSectionClick(e, 'archive')}
                    className="font-jetbrains block text-[12px] leading-[1.5] font-normal text-white/85 transition-opacity hover:opacity-65 active:opacity-50"
                  >
                    Archive
                  </a>
                </li>
                <li>
                  <a
                    href="#about"
                    onClick={(e) => handleSectionClick(e, 'about')}
                    className="font-jetbrains block text-[12px] leading-[1.5] font-normal text-white/85 transition-opacity hover:opacity-65 active:opacity-50"
                  >
                    About
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </Reveal>
      </div>

      {/* Infinite Auto-Looping Leftward GIORNO™ Marquee */}
      <Reveal delay={140} yOffset={24}>
        <div
          aria-label="GIORNO"
          className="w-full overflow-hidden pt-[40px] pb-[8px] select-none"
        >
          <div className="animate-giorno-marquee flex w-max">
            <WordmarkTrack />
            <WordmarkTrack />
          </div>
        </div>
      </Reveal>

      {/* Bottom Copyright & Credit Row (JetBrains Mono) */}
      <Reveal delay={180} yOffset={16}>
        <div className="flex h-[42px] w-full items-center justify-between px-[16px]">
          <span className="font-jetbrains text-[10px] font-normal tracking-[0.01em] text-white/95">
            © 2026 giorno.clo
          </span>
          <span className="font-jetbrains text-[10px] font-normal tracking-[0.01em] text-white/95">
            Website Made by{' '}
            <a
              href="https://www.instagram.com/rakeenarya/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 transition-opacity hover:underline hover:opacity-75 active:opacity-60"
            >
              @rakeenarya
            </a>
          </span>
        </div>
      </Reveal>
    </footer>
  );
}
