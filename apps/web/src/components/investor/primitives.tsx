import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useReveal } from '@/components/motion/Reveal';

/** Section headline. */
export function Heading({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <h2 id={id} className={cn('display text-[2rem] sm:text-[2.75rem]', className)}>
      {children}
    </h2>
  );
}

/** Headline with the paragraph that goes under it. */
export function Intro({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('max-w-2xl', className)}>
      <Heading>{title}</Heading>
      {children && <div className="mt-5 space-y-4 text-lg leading-relaxed text-soft">{children}</div>}
    </div>
  );
}

/** One band of a page. `sunk` is the slightly darker surface. */
export function Band({
  children,
  id,
  sunk,
  className,
  noReveal,
}: {
  children: ReactNode;
  id?: string;
  sunk?: boolean;
  className?: string;
  /** Opt out of the scroll-in entrance (e.g. a band that is above the fold). */
  noReveal?: boolean;
}) {
  // The entrance lives on the inner content so the surface never flashes; see
  // components/motion/Reveal.tsx for the hydration contract.
  const ref = useReveal<HTMLDivElement>();
  return (
    <section id={id} className={cn('scroll-mt-16 py-20 sm:py-28', sunk && 'bg-sunk', className)}>
      <div className="wrap" ref={noReveal ? undefined : ref}>
        {children}
      </div>
    </section>
  );
}

/** Headline on the left, content on the right. */
export function Split({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-20">
      <Heading className="text-[1.75rem] sm:text-[2.25rem]">{title}</Heading>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Questions with their answers in view. */
export function Questions({ title, items }: { title: string; items: readonly { q: string; a: string }[] }) {
  return (
    <Split title={title}>
      <dl className="divide-y divide-line border-y border-line">
        {items.map((f) => (
          <div key={f.q} className="py-6">
            <dt className="text-lg font-semibold">{f.q}</dt>
            <dd className="mt-2 leading-relaxed text-soft">{f.a}</dd>
          </div>
        ))}
      </dl>
    </Split>
  );
}
