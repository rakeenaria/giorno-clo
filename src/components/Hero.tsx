export function Hero() {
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

        <div className="pointer-events-none absolute inset-x-0 top-[74px] flex justify-center px-[28px]">
          <h1 className="font-sf max-w-[310px] text-center text-[26px] leading-[1.14] font-bold tracking-[-0.03em] text-white text-balance">
            Welcome to Giorno&apos;s Archived Vault
          </h1>
        </div>
      </div>
    </section>
  );
}
