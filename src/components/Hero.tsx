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
      </div>
    </section>
  );
}
