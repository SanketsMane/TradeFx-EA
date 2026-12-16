import { Link } from 'react-router-dom';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { useReveal } from '@/components/motion/Reveal';
import { posts } from '@/lib/blog';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, itemListSchema } from '@/lib/seo';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function BlogIndexPage() {
  const listRef = useReveal<HTMLUListElement>();
  useSeo({
    title: 'Blog — Gold EAs, SMC/ICT and MetaTrader',
    path: '/blog',
    description:
      'Plain-spoken articles on gold Expert Advisors for MetaTrader 5: how to choose one, what SMC, ICT and CRT actually mean, and how to run an EA safely.',
    jsonLd: [
      itemListSchema(posts.map((p) => ({ name: p.title, path: `/blog/${p.slug}` }))),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
      ]),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <section className="border-b border-line">
        <div className="wrap py-16 sm:py-24">
          <h1 className="display text-[2.5rem] sm:text-[3.75rem]">Blog</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">
            How gold Expert Advisors actually work, and how to judge one — the parts the
            screenshot-heavy ads leave out. Written for people deciding whether to buy, not only for
            people who already have.
          </p>
        </div>
      </section>

      <ul ref={listRef} className="wrap divide-y divide-line pb-12">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link
              to={`/blog/${p.slug}`}
              className="focus-ring group grid gap-x-20 gap-y-3 py-10 lg:grid-cols-[5fr_7fr]"
            >
              <span>
                <span className="display block text-2xl group-hover:text-action-text">{p.title}</span>
                <span className="mt-2 block text-[0.9375rem] text-faint">
                  {`${p.category} · ${fmtDate(p.datePublished)} · ${p.readingMinutes} min read`}
                </span>
              </span>
              <span className="block text-lg leading-relaxed text-soft">{p.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>

      <SiteFooter />
    </div>
  );
}
