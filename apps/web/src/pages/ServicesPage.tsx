import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { services } from '@/lib/catalog';
import { Band, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, serviceSchema } from '@/lib/seo';

export default function ServicesPage() {
  useSeo({
    title: 'Forex EA Development, Trading VPS and Custom Platforms',
    path: '/services',
    description:
      'Expert Advisor development for MT4 and MT5, low-latency forex trading VPS, multi-account execution and crypto P2P platforms — built to order by TradeFx.',
    jsonLd: [
      ...services.map((s) => serviceSchema({ name: s.name, slug: s.slug, description: s.summary })),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Services', path: '/services' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <h1 className="max-w-3xl display text-[2.5rem] sm:text-[3.75rem]">
            The work behind the trading
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            Our Expert Advisors are the product you can buy off the shelf. Everything else here we
            build to order — for traders, for funds, and for the brokers who serve them.
          </p>
        </div>
      </section>

      <div className="wrap divide-y divide-line">
        {services.map((s) => (
          <article key={s.slug} id={s.slug} className="grid scroll-mt-24 gap-8 py-14 lg:grid-cols-[5fr_7fr] lg:gap-20">
            <h2 className="display text-[1.75rem] sm:text-[2rem]">
              <Link to={`/services/${s.slug}`} className="focus-ring rounded hover:text-action-text">
                {s.name}
              </Link>
            </h2>
            <div>
              <p className="text-lg leading-relaxed text-soft">{s.summary}</p>
              <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {s.bullets.map((b) => (
                  <li key={b} className="flex gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link to={`/quote?service=${s.slug}`} className="btn btn-line btn-sm">
                  Request a quotation
                </Link>
                <Link to={`/services/${s.slug}`} className="link">
                  {`About ${s.name}`}
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      <Band sunk>
        <Split title="Something else in mind?">
          <p className="text-lg leading-relaxed text-soft">
            This list is where most projects start, not where they end. If it touches trading,
            describe it and we will tell you whether we can build it.
          </p>
          <Link to="/contact" className="btn btn-brand mt-8">
            Talk to us
          </Link>
        </Split>
      </Band>

      <SiteFooter />
    </div>
  );
}
