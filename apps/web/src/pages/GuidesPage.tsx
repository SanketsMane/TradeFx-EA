import { Link } from 'react-router-dom';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { guides } from '@/lib/guides';
import {  } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, itemListSchema } from '@/lib/seo';

export default function GuidesPage() {
  useSeo({
    title: 'Guides to Automated Forex Trading',
    path: '/guides',
    description:
      'Practical guides on running Expert Advisors — connecting an MT5 account, what gold scalping actually requires, how hedging works, and whether you need a VPS.',
    jsonLd: [
      itemListSchema(guides.map((g) => ({ name: g.title, path: `/guides/${g.slug}` }))),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Guides', path: '/guides' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <h1 className="display text-[2.5rem] sm:text-[3.75rem]">Guides</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            How automated trading actually works, including the parts that are inconvenient to
            mention. Written for people deciding whether to buy, not only for people who already
            have.
          </p>
        </div>
      </section>

      <ul className="wrap divide-y divide-line pb-12">
        {guides.map((g) => (
          <li key={g.slug}>
            <Link
              to={`/guides/${g.slug}`}
              className="focus-ring group grid gap-x-20 gap-y-3 py-10 lg:grid-cols-[5fr_7fr]"
            >
              <span className="display text-2xl group-hover:text-action-text">{g.title}</span>
              <span>
                <span className="block text-lg leading-relaxed text-soft">{g.blurb}</span>
                <span className="mt-2 block text-[0.9375rem] text-faint">{`${g.readingMinutes} minute read`}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <SiteFooter />
    </div>
  );
}
