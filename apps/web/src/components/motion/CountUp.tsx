import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface CountUpProps {
  /** The real, final value. This is what renders in static HTML. */
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * A number that counts up to its real value when scrolled into view.
 *
 * Hydration contract: the span's initial children are the fully-formatted
 * final value, so the prerendered HTML and the first client render match and a
 * no-JS / crawler reader sees the true figure. After hydration the effect takes
 * over the node's text.
 *
 * To avoid a final→0→final flash, only numbers that are BELOW the fold at load
 * animate — they are reset to 0 while off-screen and counted up on reveal.
 * Numbers already on screen (and reduced-motion viewers) keep the final value.
 */
export default function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  durationMs = 1200,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);

  const fmt = (n: number) =>
    prefix +
    n.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) +
    suffix;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Never animate under automation: the prerenderer snapshots in a headless
    // browser and would otherwise bake a mid-count "0" into the static HTML.
    if (navigator.webdriver) return;

    const reduced =
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') return;

    const vh = window.innerHeight || document.documentElement.clientHeight;
    // On screen at load: leave the real value in place, no flash, no animation.
    if (el.getBoundingClientRect().top < vh * 0.85) return;

    el.textContent = fmt(0); // off-screen, so this is never seen

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          io.unobserve(el);
          const start = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, (now - start) / durationMs);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = fmt(value * eased);
            if (t < 1) requestAnimationFrame(step);
            else el.textContent = fmt(value);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, decimals, prefix, suffix, durationMs]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {fmt(value)}
    </span>
  );
}
