import { useEffect, useRef, useState, type ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Vertical rise distance in px before popping into place */
  yOffset?: number;
}

export function Reveal({
  children,
  delay = 0,
  className = '',
  yOffset = 34,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect OS reduced-motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -16px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      <div
        data-reveal={visible ? 'visible' : 'hidden'}
        className="w-full"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'none' : `translateY(${yOffset}px) scale(0.95)`,
          transitionProperty: 'opacity, transform',
          transitionDuration: '640ms',
          transitionTimingFunction: 'cubic-bezier(0.2, 1.04, 0.32, 1)',
          transitionDelay: `${delay}ms`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
