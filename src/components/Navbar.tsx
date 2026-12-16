const DEPTH_LAYERS = [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6];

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

        {/* Solid 3D Extruded White Star-G Monogram */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Giorno home"
          className="logo-3d-stage cursor-pointer py-1 transition-opacity active:opacity-70"
        >
          <div className="logo-3d-spinner relative h-[32px] w-[40px]">
            {DEPTH_LAYERS.map((z, idx) => {
              const isFace = idx === 0 || idx === DEPTH_LAYERS.length - 1;
              return (
                <img
                  key={z}
                  src={
                    isFace
                      ? '/images/logo-star-g-white.png'
                      : '/images/logo-star-g-edge.png'
                  }
                  alt={idx === DEPTH_LAYERS.length - 1 ? 'Giorno' : ''}
                  aria-hidden={idx === DEPTH_LAYERS.length - 1 ? undefined : true}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
                  style={{ transform: `translateZ(${z}px)` }}
                  draggable={false}
                />
              );
            })}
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
