import { Reveal } from './Reveal';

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

export function GiantWordmarkFooter() {
  return (
    <footer className="w-full overflow-hidden bg-black pb-[env(safe-area-inset-bottom)] text-white">
      {/* Next Drop Notice & Instagram CTA above GIORNO™ */}
      <div className="px-[24px] pt-[40px] pb-[14px]">
        <Reveal delay={0} yOffset={24}>
          <p className="font-jetbrains text-justify text-[11px] leading-[1.7] font-normal text-white/80">
            Missed an archived piece? Follow our
            official Instagram for the next drop previews and release dates.
          </p>
        </Reveal>

        <a
          href="https://www.instagram.com/giorno.clo/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-jetbrains mt-[12px] inline-flex w-full items-center justify-between bg-white px-[16px] py-[12px] text-[11px] font-medium tracking-[0.04em] text-black transition-opacity active:opacity-80"
        >
          <span>FOLLOW @GIORNO.CLO</span>
          <span aria-hidden="true">↗</span>
        </a>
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
          <span className="font-jetbrains text-[9.5px] font-normal tracking-[0.01em] text-white/95">
            © 2026 giorno.clo
          </span>
          <span className="font-jetbrains text-[9.5px] font-normal tracking-[0.01em] text-white/95">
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
