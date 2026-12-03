import { Link, Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, ChevronRight, Clock } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { guideBySlug, guides } from '@/lib/guides';
import { Band, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema } from '@/lib/seo';

export default function GuidePage() {
  const { slug } = useParams();
  const guide = guideBySlug(slug);

  useSeo({
    title: guide?.pageTitle,
    path: `/guides/${slug ?? ''}`,
    description: guide?.metaDescription,
    type: 'article',
    jsonLd: guide
      ? [
          faqSchema(guide.faqs),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Guides', path: '/guides' },
            { name: guide.title, path: `/guides/${guide.slug}` },
          ]),
        ]
      : undefined,
  });

  if (!guide) return <Navigate to="/guides" replace />;

  const others = guides.filter((g) => g.slug !== guide.slug);

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <nav aria-label="Breadcrumb" className="border-b border-line bg-sunk">
        <ol className="wrap max-w-3xl flex items-center gap-1.5 py-3 text-sm">
          <li>
            <Link to="/" className="text-faint hover:text-fg">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5 text-faint" />
          <li>
            <Link to="/guides" className="text-faint hover:text-fg">
              Guides
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" />
          <li aria-current="page" className="truncate font-medium text-fg">
            {guide.title}
          </li>
        </ol>
      </nav>

      <article className="wrap max-w-3xl py-12 sm:py-16">
        <h1 className="display text-[2.5rem] text-fg sm:text-[3.25rem]">
          {guide.title}
        </h1>
        <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-faint">
          <Clock className="h-4 w-4" />
          {`${guide.readingMinutes} minute read`}
        </p>

        <div className="mt-6 space-y-4">
          {guide.intro.map((para) => (
            <p key={para.slice(0, 40)} className="text-lg leading-relaxed text-soft">
              {para}
            </p>
          ))}
        </div>

        {guide.sections.map((sec) => (
          <section key={sec.heading} className="mt-11">
            <h2 className="display text-[1.75rem] sm:text-[2rem]">{sec.heading}</h2>

            {sec.bullets && (
              <ul className="mt-4 space-y-2.5">
                {sec.bullets.map((b) => (
                  <li key={b} className="flex gap-3 text-base leading-relaxed text-soft">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-action" />
                    {b}
                  </li>
                ))}
              </ul>
            )}

            {sec.table && (
              <div className="mt-5 overflow-x-auto rounded-2xl border border-line">
                <table className="w-full min-w-[35rem] text-sm">
                  <thead className="border-b border-line bg-sunk text-left">
                    <tr>
                      {sec.table.head.map((h) => (
                        <th
                          key={h}
                          scope="col"
                          className="px-4 py-3 text-[0.8125rem] font-semibold text-faint"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sec.table.rows.map((row) => (
                      <tr key={row[0]}>
                        {row.map((cell, i) => (
                          <td
                            key={cell}
                            className={
                              i === 0
                                ? 'px-4 py-3 font-medium text-fg'
                                : 'px-4 py-3 text-soft'
                            }
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sec.body && (
              <div className="mt-4 space-y-4">
                {sec.body.map((para) => (
                  <p key={para.slice(0, 40)} className="text-base leading-relaxed text-soft">
                    {para}
                  </p>
                ))}
              </div>
            )}
          </section>
        ))}

        {/* The limitation is stated deliberately — see lib/guides.ts. */}
        <div className="mt-11 flex gap-3 rounded-2xl border border-warn/40 bg-warn/10 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
          <div>
            <h2 className="font-semibold text-fg">{guide.caveat.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fg">{guide.caveat.body}</p>
          </div>
        </div>

        <section className="mt-12">
          <h2 className="display text-[1.75rem] sm:text-[2rem]">Questions</h2>
          <dl className="mt-5 divide-y divide-line border-y border-line">
            {guide.faqs.map((f) => (
              <div key={f.q} className="py-5">
                <dt className="font-semibold text-fg">{f.q}</dt>
                <dd className="mt-2 text-base leading-relaxed text-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <nav className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6">
          {guide.related.map((r) => (
            <Link
              key={r.path}
              to={r.path}
              className="btn btn-line btn-sm"
            >
              <span>{r.label}</span>
             
            </Link>
          ))}
        </nav>
      </article>

      <Band sunk>
        <Split title="More guides">
          <ul className="divide-y divide-line border-y border-line">
            {others.map((g) => (
              <li key={g.slug}>
                <Link to={`/guides/${g.slug}`} className="focus-ring group block py-5">
                  <span className="text-lg font-semibold group-hover:text-action-text">{g.title}</span>
                  <span className="mt-1 block leading-relaxed text-soft">{g.blurb}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Split>
      </Band>

      <SiteFooter />
    </div>
  );
}
