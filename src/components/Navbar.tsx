export function Navbar() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-black">
      <nav
        aria-label="Primary navigation"
        className="flex h-[68px] items-center justify-between px-[20px]"
      >
        <a
          href="#archive"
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
          className="font-sf text-[10.5px] font-medium tracking-[-0.05em] text-white transition-opacity active:opacity-60"
        >
          ABOUT
        </a>
      </nav>
    </header>
  );
}
