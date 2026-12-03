import { Link } from 'react-router-dom';
import { BookOpen, BrainCircuit, FileSliders, Headset, KeyRound, Power } from 'lucide-react';
import { TELEGRAM_URL } from '@/lib/contact';
import { productBySlug } from '@/lib/catalog';
import { Heading } from './primitives';

const investor = productBySlug('investor')!;

const included = [
  { icon: Power, title: 'TradeFx Investor', body: 'The Expert Advisor file for MetaTrader 5.' },
  { icon: KeyRound, title: 'Licence code', body: 'Unlocks live and demo trading on one account.' },
  { icon: FileSliders, title: 'Ready-made settings', body: 'Files for small and large accounts. Load one and start.' },
  { icon: BrainCircuit, title: 'AI position sizing', body: 'Built into the file, with no subscription and no account to create.' },
  { icon: BookOpen, title: 'User guide', body: 'Every setting explained in plain words.' },
  { icon: Headset, title: 'Help on Telegram', body: 'We stay with you until the bot is running.' },
];

/** The order block: the box, what comes in it, and how to ask for a price. */
export default function OrderBox() {
  return (
    <section id="order" aria-labelledby="order-title" className="scroll-mt-16 py-20 sm:py-28">
      <div className="wrap">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-panel lg:grid-cols-[5fr_7fr]">
          <div className="grid place-content-center bg-raise px-6 py-12">
            <img
              src={investor.image}
              srcSet={`${investor.cardImage} 440w, ${investor.image} 900w`}
              sizes="(max-width: 1023px) 220px, 320px"
              alt="TradeFx Investor product box"
              width={investor.imageSize.w}
              height={investor.imageSize.h}
              loading="lazy"
              className="h-auto w-56 lg:w-80"
            />
          </div>
          <div className="p-6 sm:p-10 lg:p-12">
            <Heading id="order-title">Get TradeFx Investor</Heading>
            <ul className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {included.map((l) => (
                <li key={l.title} className="flex gap-3">
                  <l.icon className="mt-1 h-[1.125rem] w-[1.125rem] shrink-0 text-faint" strokeWidth={1.5} aria-hidden="true" />
                  <div>
                    <h3 className="font-semibold">{l.title}</h3>
                    <p className="mt-0.5 text-[0.9375rem] leading-relaxed text-soft">{l.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-10 border-t border-line pt-8">
              <p className="text-lg font-semibold">Priced per account</p>
              <p className="mt-1 max-w-md leading-relaxed text-soft">
                Tell us your account size and broker. We reply with a quotation, usually the next
                business day.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link to="/quote?product=investor" className="btn btn-brand">
                  Request a quotation
                </Link>
                <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="btn btn-line">
                  Ask on Telegram
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
