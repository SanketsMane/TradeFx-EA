import { useEffect, useRef, type ElementType, type ReactNode } from 'react';

/**
 * Scroll-triggered entrance, hydration-safe by construction.
 *
 * The element renders with no reveal class, so the prerendered HTML and the
 * first client render are identical and fully visible — exactly the contract
 * the `.reveal` note in index.css spells out. All class changes happen in an
 * effect, after hydration:
 *
 *  - If the viewer prefers reduced motion, or IntersectionObserver is missing,
 *    nothing happens and the content simply stays present.
 *  - An element already near the viewport on load animates in at once (no
 *    pre-hide, so there is no one-frame blink).
 *  - An element below the fold is held at opacity 0, then animated in when it
 *    scrolls into view, once.
 */
export function useReveal<T extends HTMLElement>(delayMs = 0) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Never animate under automation. The build's prerenderer snapshots
    // document.outerHTML in a headless browser; if this effect added classes
    // there, below-the-fold sections would be baked at opacity:0 into the
    // static HTML and break hydration. navigator.webdriver is true in that
    // browser (and in any crawler-like automation), false for real visitors.
    if (navigator.webdriver) return;

    const reduced =
      typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') return;

    if (delayMs) el.style.setProperty('--reveal-delay', `${delayMs}ms`);

    // Already in view on load → reveal immediately, without the hold step.
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (el.getBoundingClientRect().top < vh * 0.85) {
      el.classList.add('reveal-in');
      return;
    }

    el.classList.add('reveal-hold');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.remove('reveal-hold');
            el.classList.add('reveal-in');
            io.unobserve(el);
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [delayMs]);

  return ref;
}

interface RevealProps {
  children: ReactNode;
  /** Stagger this item relative to its neighbours. */
  delay?: number;
  className?: string;
  /** Render as something other than a div (e.g. "section", "li"). */
  as?: ElementType;
}

/** Wrap any block to give it the scroll-triggered entrance. */
export default function Reveal({ children, delay = 0, className, as }: RevealProps) {
  const ref = useReveal<HTMLElement>(delay);
  const Tag = (as ?? 'div') as ElementType;
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
