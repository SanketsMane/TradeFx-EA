import { Link, Navigate, useParams } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import { serviceBySlug, services } from '@/lib/catalog';
import { Band, Questions, Split } from '@/components/investor/primitives';
import { useSeo } from '@/lib/useSeo';
import { breadcrumbSchema, faqSchema, serviceSchema } from '@/lib/seo';
import { TELEGRAM_URL } from '@/lib/contact';

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const service = serviceBySlug(slug);

  useSeo({
    title: service?.pageTitle,
    path: `/services/${slug ?? ''}`,
    description: service?.metaDescription,
    jsonLd: service
      ? [
          serviceSchema({
            name: service.name,
            slug: service.slug,
            description: service.metaDescription,
          }),
          faqSchema(service.faqs),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
            { name: service.name, path: `/services/${service.slug}` },
          ]),
        ]
      : undefined,
  });

  if (!service) return <Navigate to="/services" replace />;

  const others = services.filter((s) => s.slug !== service.slug);

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <nav aria-label="Breadcrumb" className="border-b border-line bg-sunk">
        <ol className="wrap flex items-center gap-1.5 py-3 text-sm">
          <li>
            <Link to="/" className="text-faint hover:text-fg">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5 text-faint" />
          <li>
            <Link to="/services" className="text-faint hover:text-fg">
              Services
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" />
          <li aria-current="page" className="truncate font-medium text-fg">
            {service.name}
          </li>
        </ol>
      </nav>

      <section className="border-b border-line">
        <div className="wrap py-14 sm:py-20">
          <h1 className="display max-w-4xl text-[2.5rem] sm:text-[3.75rem]">{service.name}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-soft">{service.summary}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to={`/quote?service=${service.slug}`} className="btn btn-brand">
              Request a quotation
            </Link>
            <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="btn btn-line">
              Ask on Telegram
            </a>
          </div>
        </div>
      </section>

      <Band>
        <div className="max-w-[65ch] space-y-5 text-lg leading-relaxed text-soft">
          {service.description.map((para) => (
            <p key={para.slice(0, 40)}>{para}</p>
          ))}
        </div>
      </Band>

      <Band sunk>
        <Split title="How it works">
          <ol className="divide-y divide-line border-y border-line">
            {service.process.map((p, i) => (
              <li key={p.step} className="flex gap-5 py-5">
                <span className="figure w-6 text-2xl text-faint">{i + 1}</span>
                <div>
                  <h3 className="text-lg font-semibold">{p.step}</h3>
                  <p className="mt-1 leading-relaxed text-soft">{p.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </Split>
      </Band>

      <Band>
        <Split title="What you get">
          <ul className="divide-y divide-line border-y border-line">
            {service.deliverables.map((d) => (
              <li key={d} className="flex gap-3 py-4">
                <Check className="mt-1 h-4 w-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
          {/* Stating the limitation is the point: buyers here screen for it. */}
          <div className="mt-8 rounded-2xl bg-warn/10 p-6">
            <h3 className="font-semibold">{service.caveat.title}</h3>
            <p className="mt-1.5 leading-relaxed text-soft">{service.caveat.body}</p>
          </div>
        </Split>
      </Band>

      <Band sunk>
        <Questions title="Questions" items={service.faqs} />
      </Band>

      <Band>
        <Split title="Other services">
          <ul className="divide-y divide-line border-y border-line">
            {others.map((s) => (
              <li key={s.slug}>
                <Link to={`/services/${s.slug}`} className="focus-ring group block py-5">
                  <span className="text-lg font-semibold group-hover:text-action-text">{s.name}</span>
                  <span className="mt-1 block leading-relaxed text-soft">{s.summary}</span>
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
