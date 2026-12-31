/**
 * SEO primitives: site constants and Schema.org builders.
 *
 * Structured data is emitted as JSON-LD because it is the only format Google
 * documents as preferred, and because it keeps markup out of the render tree
 * — the page stays readable and the schema stays reviewable in one place.
 */
export const SITE = {
  name: 'TradeFx',
  origin: 'https://tradefx.in',
  tagline: 'AI-powered gold Expert Advisor',
  description:
    'TradeFx builds Expert Advisors for MetaTrader. TradeFx Gold is an AI-powered gold trading bot built on SMC, ICT and CRT.',
  logo: 'https://tradefx.in/logo.png',
  telegram: 'https://t.me/TradeFx7170',
  telegramGroup: 'https://t.me/+CGEHusOivqQxNDFl',
  instagram: 'https://www.instagram.com/tradefx.in_official/',
  youtube: 'https://www.youtube.com/@TradeFxOfficial',
} as const;

export const absolute = (path: string): string =>
  path.startsWith('http') ? path : `${SITE.origin}${path.startsWith('/') ? path : `/${path}`}`;

type Json = Record<string, unknown>;

/** Publisher identity. Emitted once, on the home page. */
export function organizationSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE.origin}/#organization`,
    name: SITE.name,
    url: SITE.origin,
    logo: { '@type': 'ImageObject', url: SITE.logo, contentUrl: SITE.logo },
    description: SITE.description,
    sameAs: [SITE.youtube, SITE.instagram, SITE.telegram, SITE.telegramGroup],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'sales',
      url: `${SITE.origin}/contact`,
      availableLanguage: ['English'],
    },
  };
}

export function websiteSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE.origin}/#website`,
    name: SITE.name,
    url: SITE.origin,
    publisher: { '@id': `${SITE.origin}/#organization` },
  };
}

/**
 * A Product, carrying an Offer only when a real, published price is passed in.
 *
 * Google requires a Product to specify one of offers / review / aggregateRating
 * — Search Console reports a bare Product as a critical error (confirmed on the
 * live homepage, Dec 2026). We will not fake a price or a rating, and structured
 * data must match what the page actually shows. Therefore:
 *   - Pass `offer` ONLY when the page visibly shows that exact price — the live,
 *     admin-set figure from the pricing API, never a hardcoded value that could
 *     drift from what the customer sees.
 *   - When no price is shown (quote-on-request), the caller omits this Product
 *     entirely rather than emitting a bare, invalid one. See ProductShell (emits
 *     it only once the price has loaded) and LandingPage (no price → no Product).
 * `price` is the raw number as a string; `currency` is its ISO 4217 code.
 */
export function productSchema(p: {
  name: string;
  slug: string;
  description: string;
  image: string;
  category: string;
  offer?: { price: string; currency: string };
}): Json {
  const schema: Json = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${SITE.origin}/products/${p.slug}/#product`,
    name: p.name,
    description: p.description,
    image: absolute(p.image),
    category: p.category,
    brand: { '@type': 'Brand', name: SITE.name },
    url: `${SITE.origin}/products/${p.slug}`,
  };
  if (p.offer) {
    schema.offers = {
      '@type': 'Offer',
      price: p.offer.price,
      priceCurrency: p.offer.currency,
      availability: 'https://schema.org/InStock',
      url: `${SITE.origin}/products/${p.slug}`,
    };
  }
  return schema;
}

/**
 * A blog article. Author and publisher both resolve to the TradeFx
 * Organization — we do not invent individual author personas.
 */
export function articleSchema(a: {
  title: string;
  slug: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  image?: string;
}): Json {
  const url = `${SITE.origin}/blog/${a.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}/#article`,
    headline: a.title,
    description: a.description,
    datePublished: a.datePublished,
    dateModified: a.dateModified ?? a.datePublished,
    image: a.image ? absolute(a.image) : SITE.logo,
    author: { '@id': `${SITE.origin}/#organization` },
    publisher: { '@id': `${SITE.origin}/#organization` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
  };
}

export function faqSchema(faqs: { q: string; a: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function breadcrumbSchema(trail: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.name,
      item: absolute(t.path),
    })),
  };
}

export function serviceSchema(s: { name: string; slug: string; description: string }): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: s.name,
    description: s.description,
    provider: { '@id': `${SITE.origin}/#organization` },
    url: `${SITE.origin}/services/${s.slug}`,
    areaServed: 'Worldwide',
  };
}

export function itemListSchema(items: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      url: absolute(it.path),
    })),
  };
}
