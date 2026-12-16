/**
 * Generates public/sitemap.xml at build time.
 *
 * Product URLs are read out of the catalogue rather than hardcoded — a static
 * sitemap silently goes stale the first time a product is added or renamed,
 * and a sitemap listing a 404 is worse than no sitemap.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const ORIGIN = 'https://tradefx.in';
const TODAY = new Date().toISOString().slice(0, 10);

/**
 * Real last-modified date for a route, from the most recent git commit that
 * touched any of its source files. A genuine, varied lastmod is a signal Google
 * trusts; one identical date on every URL teaches it to ignore lastmod entirely.
 * Falls back to today's date when git history is unavailable (e.g. a shallow or
 * source-only checkout), which is still valid and never in the future.
 */
const SRC = resolve(here, '..');
function lastmodFor(files) {
  const existing = files.map((f) => resolve(SRC, f)).filter((f) => {
    try { readFileSync(f); return true; } catch { return false; }
  });
  if (existing.length === 0) return TODAY;
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...existing], {
      cwd: SRC,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    // %cs is YYYY-MM-DD already; guard against empty (untracked) and future dates.
    if (/^\d{4}-\d{2}-\d{2}$/.test(out) && out <= TODAY) return out;
  } catch {
    /* no git / not a repo: fall through */
  }
  return TODAY;
}

const catalog = readFileSync(resolve(here, '../src/lib/catalog.ts'), 'utf8');

/*
 * Only the `products` array. Services share the same `slug:` shape at the same
 * indent, but they are anchors on /services, not pages — matching the whole
 * file put /products/ea-development in the sitemap, pointing at a 404.
 */
const productsBlock = catalog.match(/export const products: Product\[\] = \[([\s\S]*?)\n\];/);
if (!productsBlock) throw new Error('Could not locate the products array in catalog.ts.');

const productSlugs = [...productsBlock[1].matchAll(/^\s{4}slug: '([a-z0-9-]+)',$/gm)].map((m) => m[1]);

// Services now have their own pages rather than being anchors on /services.
const servicesBlock = catalog.match(/export const services: Service\[\] = \[([\s\S]*?)\n\];/);
if (!servicesBlock) throw new Error('Could not locate the services array in catalog.ts.');
const serviceSlugs = [...servicesBlock[1].matchAll(/^\s{4}slug: '([a-z0-9-]+)',$/gm)].map((m) => m[1]);
if (serviceSlugs.length === 0) throw new Error('No service slugs found in catalog.ts.');
if (productSlugs.length === 0) {
  throw new Error('No product slugs found in catalog.ts — the sitemap would be incomplete.');
}

const guidesSrc = readFileSync(resolve(here, '../src/lib/guides.ts'), 'utf8');
const guidesBlock = guidesSrc.match(/export const guides: Guide\[\] = \[([\s\S]*?)\n\];/);
if (!guidesBlock) throw new Error('Could not locate the guides array in guides.ts.');
const guideSlugs = [...guidesBlock[1].matchAll(/^\s{4}slug: '([a-z0-9-]+)',$/gm)].map((m) => m[1]);

const blogSrc = readFileSync(resolve(here, '../src/lib/blog.ts'), 'utf8');
const blogBlock = blogSrc.match(/export const posts: BlogPost\[\] = \[([\s\S]*?)\n\];/);
if (!blogBlock) throw new Error('Could not locate the posts array in blog.ts.');
const blogSlugs = [...blogBlock[1].matchAll(/^\s{4}slug: '([a-z0-9-]+)',$/gm)].map((m) => m[1]);
if (blogSlugs.length === 0) throw new Error('No blog slugs found in blog.ts.');

const CATALOG = 'src/lib/catalog.ts';
const GUIDES = 'src/lib/guides.ts';
const BLOG = 'src/lib/blog.ts';

/** Public, indexable routes. Anything behind a login is deliberately absent.
 *  `src` lists the files whose last commit dates the page, for a real lastmod. */
const routes = [
  { path: '/', priority: '1.0', changefreq: 'weekly', src: ['src/pages/LandingPage.tsx', CATALOG] },
  { path: '/products', priority: '0.9', changefreq: 'weekly', src: ['src/pages/ProductsPage.tsx', CATALOG] },
  { path: '/products/compare', priority: '0.9', changefreq: 'monthly', src: ['src/pages/CompareProductsPage.tsx', CATALOG] },
  ...productSlugs.map((s) => ({ path: `/products/${s}`, priority: '0.8', changefreq: 'monthly', src: [CATALOG] })),
  { path: '/services', priority: '0.8', changefreq: 'monthly', src: ['src/pages/ServicesPage.tsx', CATALOG] },
  ...serviceSlugs.map((s) => ({ path: `/services/${s}`, priority: '0.8', changefreq: 'monthly', src: [CATALOG] })),
  { path: '/supported-brokers', priority: '0.8', changefreq: 'monthly', src: ['src/pages/SupportedBrokersPage.tsx'] },
  { path: '/how-it-works', priority: '0.7', changefreq: 'monthly', src: ['src/pages/HowItWorksPage.tsx'] },
  { path: '/forex-vps', priority: '0.8', changefreq: 'monthly', src: ['src/pages/ForexVpsMarketingPage.tsx'] },
  { path: '/backtest', priority: '0.8', changefreq: 'weekly', src: ['src/pages/BacktestPage.tsx', 'src/data/sanketsGoldBacktest.ts'] },
  { path: '/faq', priority: '0.7', changefreq: 'monthly', src: ['src/pages/FaqPage.tsx'] },
  { path: '/guides', priority: '0.7', changefreq: 'weekly', src: ['src/pages/GuidesPage.tsx', GUIDES] },
  ...guideSlugs.map((g) => ({ path: `/guides/${g}`, priority: '0.7', changefreq: 'monthly', src: [GUIDES] })),
  { path: '/blog', priority: '0.7', changefreq: 'weekly', src: ['src/pages/BlogIndexPage.tsx', BLOG] },
  ...blogSlugs.map((s) => ({ path: `/blog/${s}`, priority: '0.7', changefreq: 'monthly', src: [BLOG] })),
  { path: '/quote', priority: '0.7', changefreq: 'monthly', src: ['src/pages/QuotePage.tsx'] },
  { path: '/contact', priority: '0.6', changefreq: 'monthly', src: ['src/pages/ContactPage.tsx'] },
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${ORIGIN}${r.path}</loc>
    <lastmod>${lastmodFor(r.src)}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

writeFileSync(resolve(here, '../public/sitemap.xml'), xml);
console.log(
  `sitemap.xml: ${routes.length} URLs (${productSlugs.length} products, ${serviceSlugs.length} services, ${guideSlugs.length} guides, ${blogSlugs.length} blog posts)`,
);
