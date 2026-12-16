import type { MouseEvent } from 'react';

const NAVBAR_HEIGHT = 68;

export function Navbar() {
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
      targetY =
        target.getBoundingClientRect().top + window.scrollY - NAVBAR_HEIGHT;
    }

    window.scrollTo({
      top: Math.max(0, Math.round(targetY)),
      behavior: 'smooth',
    });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-black">
      <nav
        aria-label="Primary navigation"
        className="flex h-[68px] items-center justify-between px-[20px]"
      >
        <a
          href="#archive"
          onClick={(e) => handleNavClick(e, 'archive')}
          className="font-sf text-[10.5px] font-medium tracking-[-0.05em] text-white transition-opacity active:opacity-60"
        >
          ARCHIVE
        </a>

        {/* Single-layer crisp white Star-G spinning in 3D */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Giorno home"
          className="logo-3d-stage cursor-pointer py-1 transition-opacity active:opacity-70"
        >
          <div className="logo-3d-spinner relative h-[32px] w-[40px]">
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
          className="font-sf text-[10.5px] font-medium tracking-[-0.05em] text-white transition-opacity active:opacity-60"
        >
          ABOUT
        </a>
      </nav>
    </header>
  );
}
