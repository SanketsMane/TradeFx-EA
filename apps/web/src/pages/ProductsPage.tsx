import { Link } from 'react-router-dom';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import ProductCard from '@/components/marketing/ProductCard';
import Mql5Badge from '@/components/marketing/Mql5Badge';
import { ExternalLink } from 'lucide-react';
import { Band, Heading, Intro } from '@/components/investor/primitives';
import { productBySlug, products } from '@/lib/catalog';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, itemListSchema } from '@/lib/seo';

const investor = productBySlug('investor')!;

const included = [
  { title: 'A licence code', body: 'One code for one trading account, sent once your purchase is confirmed.' },
  { title: 'Help with the setup', body: 'We stay with you on Telegram until the Expert Advisor is trading.' },
  { title: 'Your own broker account', body: 'The money stays with your broker, in your name. We cannot withdraw it.' },
];

export default function ProductsPage() {
  useSeo({
    title: 'Expert Advisors for MT4 and MT5',
    path: '/products',
    description:
      'TradeFx Investor trades gold with AI, SMC, ICT and CRT. Scalper, Infinity and Heddge cover gold scalping, four currency pairs and hedging on MetaTrader.',
    jsonLd: [
      itemListSchema(products.map((p) => ({ name: p.name, path: `/products/${p.slug}` }))),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Expert Advisors', path: '/products' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />
      <main>
        <section className="border-b border-line">
          <div className="wrap grid items-center gap-12 py-14 lg:grid-cols-[7fr_5fr] lg:gap-20 lg:py-20">
            <div>
              <h1 className="display text-[2.5rem] sm:text-[3.75rem]">Expert Advisors for MetaTrader</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">
                <span>Our main product is TradeFx Investor. </span>
                <span>{investor.summary}</span>
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/products/investor" className="btn btn-brand">
                  See TradeFx Investor
                </Link>
                {investor.mql5Url && (
                  <a href={investor.mql5Url} target="_blank" rel="noreferrer" className="btn btn-line">
                    Buy on MQL5 Market
                    <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                )}
                <Link to="/products/compare" className="btn btn-line">
                  Compare all four
                </Link>
              </div>
              {investor.mql5Url && <Mql5Badge href={investor.mql5Url} className="mt-7" />}
            </div>
            <div className="grid place-content-center rounded-3xl bg-raise py-10">
              <img
                src={investor.image}
                srcSet={`${investor.cardImage} 440w, ${investor.image} 900w`}
                sizes="(max-width: 1023px) 220px, 280px"
                alt="TradeFx Investor product box"
                width={investor.imageSize.w}
                height={investor.imageSize.h}
                {...{ fetchpriority: 'high' }}
                className="h-auto w-56 lg:w-[17.5rem]"
              />
            </div>
          </div>
        </section>

        <Band>
          <Heading>Three more, each with one job</Heading>
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {products
              .filter((p) => p.slug !== 'investor')
              .map((p) => (
                <li key={p.slug}>
                  <ProductCard product={p} />
                </li>
              ))}
          </ul>
        </Band>

        <Band sunk>
          <Heading>With every licence</Heading>
          <dl className="mt-12 grid gap-10 md:grid-cols-3">
            {included.map((i) => (
              <div key={i.title} className="border-t border-line pt-5">
                <dt className="text-lg font-semibold">{i.title}</dt>
                <dd className="mt-2 leading-relaxed text-soft">{i.body}</dd>
              </div>
            ))}
          </dl>
        </Band>

        <Band>
          <Intro title="Not sure which one fits?">
            <p>
              Tell us your account size, your broker and how large a loss you could sit through. We
              will suggest one and quote for it.
            </p>
          </Intro>
          <Link to="/quote" className="btn btn-brand mt-8">
            Request a quotation
          </Link>
        </Band>
      </main>
      <SiteFooter />
    </div>
  );
}
