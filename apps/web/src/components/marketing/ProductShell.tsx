import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, ExternalLink } from 'lucide-react';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import ProductCard from './ProductCard';
import Mql5Badge from './Mql5Badge';
import { Band, Heading } from '@/components/investor/primitives';
import { productBySlug, products, type ProductSlug } from '@/lib/catalog';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema, productSchema } from '@/lib/seo';
import { TELEGRAM_URL } from '@/lib/contact';
import { pricingApi, formatMoney, type ProductPriceView } from '@/lib/api';

/** Live price line for a product. Falls back silently to the generic label. */
function PriceTag({ price }: { price: ProductPriceView | null }) {
  if (!price) return <p className="mt-4 text-sm text-faint">Priced per account</p>;
  // Each dynamic value lives in its own element and the connective copy is a
  // single template-literal text node. Mixing bare static text with {expr}
  // siblings would render as several adjacent text nodes; the prerender
  // snapshots client DOM (no hydration comment markers), so on re-parse those
  // collapse into one node and hydration fails (React #425). See the price
  // seed note below and the prerender script. Spacing between the two price
  // figures is a className margin, never a bare {' '} text node, for the same
  // reason.
  const tail = ` for one account · +${formatMoney(price.extraAccountPrice, price.currency)} per additional account`;
  if (price.salePrice) {
    return (
      <p className="mt-4 text-sm text-soft">
        <span className="text-faint line-through">
          {formatMoney(price.basePrice, price.currency)}
        </span>
        <span className="ml-2 font-semibold text-price">
          {formatMoney(price.salePrice, price.currency)}
        </span>
        {tail}
      </p>
    );
  }
  return (
    <p className="mt-4 text-sm text-soft">
      <span className="font-semibold">{formatMoney(price.basePrice, price.currency)}</span>
      {tail}
    </p>
  );
}

/**
 * The frame every product page shares: order band, features, what is included,
 * questions. Each page in src/pages/products passes in the part that only it
 * has, as `children`.
 */
export default function ProductShell({
  slug,
  title,
  children,
}: {
  slug: ProductSlug;
  /** Page title for search results. */
  title: string;
  children: ReactNode;
}) {
  const product = productBySlug(slug)!;
  const others = products.filter((p) => p.slug !== slug);

  // The displayed price is the admin-set figure from the API. We emit the
  // Product/Offer structured data only once that price has loaded, so the
  // markup always matches the price the customer actually sees — and never a
  // bare, invalid Product (nor a hardcoded price that could drift).
  //
  // Seed from the snapshot the prerender injects (window.__TFX_PRICES__) so the
  // client's first render reproduces the static HTML exactly — otherwise the
  // price line and its Offer markup would differ and hydration would fail. When
  // there is no seed (ordinary dev/runtime) we start null and the effect fills
  // it in, matching the seedless snapshot a local build produces.
  const [price, setPrice] = useState<ProductPriceView | null>(() => {
    const seed =
      typeof window !== 'undefined'
        ? (window as unknown as { __TFX_PRICES__?: ProductPriceView[] }).__TFX_PRICES__
        : null;
    return seed?.find((r) => r.productSlug === slug) ?? null;
  });
  useEffect(() => {
    let alive = true;
    pricingApi
      .list()
      .then((rows) => {
        if (alive) setPrice(rows.find((r) => r.productSlug === slug) ?? null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [slug]);

  useSeo({
    title,
    path: `/products/${slug}`,
    description: product.summary,
    image: product.cardImage,
    jsonLd: [
      ...(price
        ? [
            productSchema({
              name: product.name,
              slug: product.slug,
              description: product.summary,
              image: product.cardImage,
              category: product.strategy,
              offer: { price: price.salePrice ?? price.basePrice, currency: price.currency },
            }),
          ]
        : []),
      faqSchema(product.faqs),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Expert Advisors', path: '/products' },
        { name: product.name, path: `/products/${slug}` },
      ]),
    ],
  });

  const spec = [
    ['Market', product.markets],
    ['Platform', product.platform],
    ['Account', product.compare.accountType],
    ['Trades', product.compare.frequency],
    ['Holds for', product.compare.horizon],
  ];

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <main>
        <section className="border-b border-line">
          <nav aria-label="Breadcrumb" className="wrap pt-5">
            <ol className="flex items-center gap-1 text-sm text-soft">
              <li>
                <Link to="/" className="focus-ring rounded hover:text-fg">
                  Home
                </Link>
              </li>
              <ChevronRight className="h-4 w-4 text-faint" strokeWidth={1.5} aria-hidden="true" />
              <li>
                <Link to="/products" className="focus-ring rounded hover:text-fg">
                  Products
                </Link>
              </li>
              <ChevronRight className="h-4 w-4 text-faint" strokeWidth={1.5} aria-hidden="true" />
              <li aria-current="page" className="text-fg">
                {product.name}
              </li>
            </ol>
          </nav>

          <div className="wrap grid items-center gap-10 pb-16 pt-8 lg:grid-cols-[5fr_7fr] lg:gap-20 lg:pb-20">
            <div className="grid place-content-center rounded-3xl bg-raise py-10">
              <img
                src={product.image}
                srcSet={`${product.cardImage} 440w, ${product.image} 900w`}
                sizes="(max-width: 1023px) 220px, 300px"
                alt={`${product.name} product box`}
                width={product.imageSize.w}
                height={product.imageSize.h}
                {...{ fetchpriority: 'high' }}
                className="h-auto w-56 lg:w-[18.75rem]"
              />
            </div>
            <div>
              <h1 className="display text-[3rem] leading-none sm:text-[4.25rem]">{product.name}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-soft">{product.summary}</p>
              <ul className="mt-6 grid max-w-xl gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {product.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to={`/quote?product=${slug}`} className="btn btn-brand">
                  Request a quotation
                </Link>
                {product.mql5Url && (
                  <a href={product.mql5Url} target="_blank" rel="noreferrer" className="btn btn-line">
                    Buy on MQL5 Market
                    <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                )}
                <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="btn btn-line">
                  Ask on Telegram
                </a>
              </div>
              <PriceTag price={price} />
              {product.mql5Url && (
                <>
                  <Mql5Badge href={product.mql5Url} className="mt-6" />
                  <p className="mt-3 text-sm text-soft">
                    {`${product.name} is also available on the MQL5 Market.`}
                  </p>
                </>
              )}
            </div>
          </div>
        </section>

        {children}

        <Band>
          <div className="grid gap-12 lg:grid-cols-[7fr_5fr] lg:gap-20">
            <div className="max-w-[65ch] space-y-5 text-lg leading-relaxed text-soft">
              {product.description.map((para) => (
                <p key={para.slice(0, 40)}>{para}</p>
              ))}
            </div>
            <dl className="self-start divide-y divide-line border-y border-line">
              {spec.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-4">
                  <dt className="text-soft">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Band>

        {product.features && (
          <Band sunk>
            <Heading>What it does on your account</Heading>
            <dl className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {product.features.map((f) => (
                <div key={f.title} className="border-t border-line pt-5">
                  <dt className="text-lg font-semibold">{f.title}</dt>
                  <dd className="mt-2 leading-relaxed text-soft">{f.body}</dd>
                </div>
              ))}
            </dl>
          </Band>
        )}

        <Band>
          <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
            {[
              { head: 'What you get', list: product.included },
              { head: 'What you need', list: product.requirements },
            ].map((col) => (
              <div key={col.head}>
                <Heading className="text-[1.75rem] sm:text-[2rem]">{col.head}</Heading>
                <ul className="mt-6 divide-y divide-line border-y border-line">
                  {col.list.map((i) => (
                    <li key={i} className="flex gap-3 py-3.5">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
                      <span>{i}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Band>

        <Band sunk>
          <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-20">
            <div>
              <Heading>{`Questions about ${product.shortName}`}</Heading>
              <p className="mt-5">
                <Link to="/faq" className="link">
                  All questions
                </Link>
              </p>
            </div>
            <dl className="divide-y divide-line border-y border-line">
              {product.faqs.map((f) => (
                <div key={f.q} className="py-6">
                  <dt className="text-lg font-semibold">{f.q}</dt>
                  <dd className="mt-2 leading-relaxed text-soft">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Band>

        <Band>
          <Heading>Other bots from TradeFx</Heading>
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {others.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </Band>
      </main>

      <SiteFooter />
    </div>
  );
}
