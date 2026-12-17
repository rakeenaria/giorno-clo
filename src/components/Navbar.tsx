import { useEffect, useState, type MouseEvent } from 'react';

const NAVBAR_HEIGHT = 68;

export function Navbar() {
  const [isAtTop, setIsAtTop] = useState(true);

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

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (
    e: MouseEvent<HTMLAnchorElement>,
    sectionId: 'archive' | 'about'
  ) => {
    e.preventDefault();
    const target = document.getElementById(sectionId);
    if (!target) return;

    const runway = target.closest<HTMLElement>('[data-sticky-runway]');
    const sticky = target.closest<HTMLElement>('[data-sticky-content]');

    let targetY: number;

    if (runway && sticky) {
      // Compute from the non-sticky runway wrapper so clicking ARCHIVE or ABOUT
      // works identically whether the user is at the top, middle, or bottom of the page.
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
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Soft top vignette gradient when at top so navbar blends seamlessly into Hero */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[112px] bg-gradient-to-b from-black/75 via-black/30 to-transparent transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isAtTop ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Solid black navbar background fades in smoothly once scrolled down */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isAtTop ? 'opacity-0' : 'opacity-100'
        }`}
      />

      <nav
        aria-label="Primary navigation"
        className="relative z-10 flex h-[68px] items-center justify-between px-[24px]"
      >
        <a
          href="#archive"
          onClick={(e) => handleNavClick(e, 'archive')}
          className="font-sf text-[10.5px] font-regular tracking-[-0.05em] text-white transition-opacity active:opacity-60"
        >
          ARCHIVE
        </a>

        {/* Single-layer crisp white Star-G spinning in 3D (larger & slightly lowered near Welcome at top) */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Giorno home"
          style={{
            transform: isAtTop
              ? 'translateY(32px) scale(1)'
              : 'translateY(0px) scale(0.615)',
          }}
          className="logo-3d-stage cursor-pointer py-1 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] active:opacity-70"
        >
          <div className="logo-3d-spinner relative h-[52px] w-[66px]">
            <img
              src="/images/logo-star-g-white.png"
              alt="Giorno"
              className="h-full w-full object-contain select-none"
              draggable={false}
            />
          </div>
        </button>

        <a
          href="#about"
          onClick={(e) => handleNavClick(e, 'about')}
          className="font-sf text-[10.5px] font-regular tracking-[-0.05em] text-white transition-opacity active:opacity-60"
        >
          ABOUT
        </a>
      </nav>
    </header>
  );
}
