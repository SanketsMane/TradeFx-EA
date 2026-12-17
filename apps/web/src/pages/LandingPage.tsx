import { Link } from 'react-router-dom';
import {
  BrainCircuit,
  CalendarClock,
  Headset,
  Layers,
  MonitorCheck,
  Newspaper,
  ShieldCheck,
  Target,
  type LucideIcon,
} from 'lucide-react';
import SiteHeader from '@/components/marketing/SiteHeader';
import SiteFooter from '@/components/marketing/SiteFooter';
import ProductCard from '@/components/marketing/ProductCard';
import Mql5Badge from '@/components/marketing/Mql5Badge';
import TrustBar from '@/components/marketing/TrustBar';
import KillzoneSection from '@/components/investor/KillzoneSection';
import TradeReplay from '@/components/investor/TradeReplay';
import VideoEmbed from '@/components/marketing/VideoEmbed';
import { BotOnChart } from '@/components/investor/BotPanel';
import Backtest from '@/components/investor/Backtest';
import { AiSizing, DailyLimit, DailyRange } from '@/components/investor/Explainers';
import OrderBox from '@/components/investor/OrderBox';
import { Band, Heading, Intro } from '@/components/investor/primitives';
import { productBySlug, products } from '@/lib/catalog';
import { useSeo } from '@/lib/useSeo';
import { cn } from '@/lib/utils';
import { itemListSchema, organizationSchema, websiteSchema } from '@/lib/seo';

const investor = productBySlug('investor')!;

const facts = [
  ['13 strategies', 'in one Expert Advisor'],
  ['Gold only', 'XAUUSD on MetaTrader 5'],
  ['SMC, ICT and CRT', 'read on every candle'],
  ['A stop loss', 'on every trade'],
];

type Feature = { icon: LucideIcon; text: string };
const left: Feature[] = [
  { icon: CalendarClock, text: 'Watches gold day and night, Monday to Friday' },
  { icon: Layers, text: '13 strategies that share one risk limit' },
  { icon: BrainCircuit, text: 'AI sizes each trade by the quality of the setup' },
  { icon: Newspaper, text: 'Pauses around high-impact US news' },
];
const right: Feature[] = [
  { icon: MonitorCheck, text: 'Runs in your own MetaTrader 5' },
  { icon: Headset, text: 'Installed with you on Telegram' },
  { icon: ShieldCheck, text: 'Daily loss and drawdown limits' },
  { icon: Target, text: 'A stop loss and a target on every trade' },
];

const controls = [
  ['Switch strategies off', 'One click each, while the rest keep trading.'],
  ['See who took the trade', 'Every trade is labelled with the strategy that opened it.'],
  ['Let the lot size follow', 'Auto mode grows and shrinks it with your balance.'],
  ['Test it yourself', 'Run your own backtest in the MT5 Strategy Tester.'],
];

const limits = [
  ['Daily loss limit', '6%', 'No new trades until the next day'],
  ['Drawdown stop', '25%', 'Closes everything and stops'],
  ['Smaller lots from', '12%', 'Trade size drops as drawdown grows'],
  ['Most one trade can risk', '3%', 'Measured against current equity'],
  ['Most all open trades can risk', '20%', 'Counted across every strategy'],
  ['Spread limit', '60 points', 'Waits when the spread is wider'],
];

const calm = [
  ['It never chases a loss', 'Trade size comes from your settings. It does not go up to win money back.'],
  ['It does not get tired', 'The setup at 3 in the morning gets the same attention as the one at noon.'],
  ['It knows when to leave', 'The exit is decided before the trade is opened, on both sides.'],
  ['You keep the off switch', 'Pause it or close every trade from the chart whenever you want.'],
];

const warnings = [
  ['Has no stop loss', 'It can win for months, then give it all back in one trade that never closes.'],
  ['Doubles after a loss', 'Martingale looks smooth in a backtest until the losing run that empties the account.'],
  ['Only shows winners', 'Every strategy has losing months. If you cannot see them, somebody removed them.'],
  ['Promises a monthly profit', 'Nobody knows what gold will do next month, and neither does a bot.'],
];

const steps = [
  'We coded the SMC, ICT and CRT setups and ran them on gold, tick by tick.',
  'We tried every change on one stretch of history and checked it on another.',
  'We dropped whatever only worked once, including an AI filter that looked great on old prices.',
];

/** Transparent, so one picture works on both themes and at any width. */
function HeroArt() {
  return (
    <picture>
      <source
        media="(min-width: 1024px)"
        srcSet="/art/hero-1600.webp 1600w, /art/hero.webp 3200w"
        sizes="min(106vw, 110rem)"
        width={3200}
        height={1333}
      />
      <img
        src="/art/hero-m.webp"
        alt="TradeFx Gold product box in front of a gold price chart made of solid gold bars"
        width={1080}
        height={1216}
        {...{ fetchpriority: 'high' }}
        className="-mx-5 h-auto w-[calc(100%+2.5rem)] max-w-none sm:-mr-8 sm:ml-auto sm:w-[80%] lg:absolute lg:left-[67%] lg:top-1/2 lg:h-[min(100%,32rem,44vw)] lg:w-auto lg:max-w-none lg:-translate-x-[62.7%] lg:-translate-y-1/2"
      />
    </picture>
  );
}

function Features({ items, side }: { items: Feature[]; side: 'left' | 'right' }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((f) => (
        <li
          key={f.text}
          className={cn('flex min-h-[5.5rem] items-center gap-4 py-4 text-lg leading-snug', side === 'left' && 'lg:flex-row-reverse lg:text-right')}
        >
          <f.icon className="h-5 w-5 shrink-0 text-faint" strokeWidth={1.5} aria-hidden="true" />
          <span>{f.text}</span>
        </li>
      ))}
    </ul>
  );
}

export default function LandingPage() {
  useSeo({
    title: 'AI-Powered Gold Trading EA for MT5',
    path: '/',
    image: '/art/share.jpg',
    description:
      'TradeFx Gold is an AI-powered Expert Advisor that trades gold on MetaTrader 5 with SMC, ICT and CRT strategies. See the backtest, losing months included.',
    jsonLd: [
      organizationSchema(),
      websiteSchema(),
      // No Product schema here: the homepage shows no price, and a Product
      // without offers/review/aggregateRating is an invalid Product snippet.
      // The priced Product lives on each /products/* page. ItemList is fine.
      itemListSchema(products.map((p) => ({ name: p.name, path: `/products/${p.slug}` }))),
    ],
  });

  return (
    <div className="site min-h-screen">
      <SiteHeader />

      <main>
        {/* ---------------- Hero ---------------- */}
        <section className="overflow-hidden">
          <div className="wrap relative pt-14 lg:flex lg:min-h-[clamp(30rem,100svh-10.5rem,54rem)] lg:items-center lg:py-12">
            <div className="relative z-10 lg:w-[46%]">
              <h1 className="display text-[min(2.6rem,10.9vw)] leading-[1.04] sm:text-[4rem] lg:text-[3.1rem] xl:text-[4.1rem]">
                The AI-powered Expert Advisor for gold
              </h1>
              <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-soft xl:text-xl xl:leading-relaxed">
                TradeFx Gold trades XAUUSD in your MetaTrader 5 with SMC, ICT and CRT strategies
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/quote?product=investor" className="btn btn-brand">
                  Request a quotation
                </Link>
                <a href="#results" className="btn btn-line">
                  See the backtest
                </a>
              </div>
              {investor.mql5Url && <Mql5Badge href={investor.mql5Url} className="mt-7" />}
            </div>
            <HeroArt />
          </div>
        </section>

        <TrustBar />

        <section aria-label="In short" className="border-y border-line">
          <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-5 py-6 lg:grid-cols-4">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="font-semibold sm:text-lg">{k}</dt>
                <dd className="text-[0.9375rem] text-soft">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------------- Video walkthrough ---------------- */}
        <Band sunk>
          <Intro title="See TradeFx Gold in action" className="mb-12">
            <p>A short look at the gold trading bot running in MetaTrader 5.</p>
          </Intro>
          <VideoEmbed id="xoL98eYrHVg" title="TradeFx Gold" />
        </Band>

        {/* ---------------- Trade replay ---------------- */}
        <Band>
          <Intro title="Watch it take a trade" className="mb-12">
            <p>Pick a method and the bot’s own trade plays back on the gold chart.</p>
          </Intro>
          <TradeReplay />
          <p className="mt-5 text-sm leading-relaxed text-faint lg:ml-[23.75rem]">
            Three winning backtest trades, picked to show how each method works. About three in ten
            trades in the same backtest lost.
          </p>
        </Band>

        {/* ---------------- ICT windows ---------------- */}
        <Band sunk>
          <KillzoneSection />
        </Band>

        {/* ---------------- Features around the box ---------------- */}
        <Band>
          <Heading className="mx-auto max-w-[18ch] text-center">An AI-powered bot that only trades gold</Heading>
          <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1fr_18.75rem_1fr] lg:gap-14">
            <img
              src={investor.image}
              srcSet={`${investor.cardImage} 440w, ${investor.image} 900w`}
              sizes="300px"
              alt="TradeFx Gold product box"
              width={investor.imageSize.w}
              height={investor.imageSize.h}
              loading="lazy"
              className="mx-auto h-auto w-52 lg:order-2 lg:w-full"
            />
            <div className="lg:order-1">
              <Features items={left} side="left" />
            </div>
            <div className="-mt-10 lg:order-3 lg:mt-0">
              <Features items={right} side="right" />
            </div>
          </div>
        </Band>

        {/* ---------------- On-chart panel ---------------- */}
        <Band sunk>
          <Intro title="The whole bot on one panel" className="mb-12">
            <p>
              Balance, risk, open trades and all 13 strategies sit on your chart. Pause the bot or
              close everything with a click.
            </p>
          </Intro>
          <BotOnChart />
          <dl className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {controls.map(([k, v]) => (
              <div key={k}>
                <dt className="font-semibold">{k}</dt>
                <dd className="mt-1 leading-relaxed text-soft">{v}</dd>
              </div>
            ))}
          </dl>
        </Band>

        {/* ---------------- Protection ---------------- */}
        <Band>
          <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
            <div className="flex flex-col">
              <Intro title="It stops before the damage does">
                <p>
                  Drawdown protection comes built in. Set the limits to your own rules, or to the
                  rules of your prop firm. These are the defaults.
                </p>
              </Intro>
              <DailyLimit className="mt-12 flex-1" />
            </div>
            <dl className="divide-y divide-line border-y border-line">
              {limits.map(([name, value, note]) => (
                <div key={name} className="grid grid-cols-[1fr_auto] gap-x-6 py-5">
                  <dt className="text-lg font-medium">{name}</dt>
                  <dd className="figure row-span-2 self-center text-[1.75rem]">{value}</dd>
                  <dd className="text-soft">{note}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Band>

        {/* ---------------- Backtest ---------------- */}
        <Band sunk id="results">
          <Intro title="The backtest, losing months included" className="mb-12">
            <p>Almost three years of gold prices, up to 30 November 2026, with the same small trade size throughout.</p>
          </Intro>
          <Backtest />
        </Band>

        {/* ---------------- AI sizing ---------------- */}
        <Band>
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <Intro title="The AI decides how big, not whether">
              <p>
                Before each trade, a model built into the bot reads 20 facts about the market and
                rates the setup. A strong one gets a larger lot and a weak one gets a smaller lot.
                It works in Auto lot mode.
              </p>
              <p>
                We also tried an AI that skipped trades it did not like. It looked brilliant on old
                prices and failed on new ones, so we left it out.
              </p>
            </Intro>
            <AiSizing />
          </div>
        </Band>

        {/* ---------------- Large orders ---------------- */}
        <section className="wrap">
          <img
            src="/art/candles.webp"
            alt="The gold price in early 2026, built from solid gold and bronze candlesticks"
            width={2400}
            height={874}
            loading="lazy"
            className="h-auto w-full"
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-2 lg:gap-20">
            <Heading>Large orders leave marks on the chart</Heading>
            <div className="space-y-4 text-lg leading-relaxed text-soft">
              <p>
                A bank cannot buy gold all at once without moving the price against itself. So price
                gets pushed to where other traders’ stops are waiting, the orders are filled there,
                and the market turns.
              </p>
              <p>
                SMC, ICT and CRT are three ways of reading those marks. Doing it by hand takes hours
                at a screen. The bot does it on every candle.
              </p>
            </div>
          </div>
        </section>

        {/* ---------------- Why gold ---------------- */}
        <Band>
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <div className="lg:order-2">
              <Intro title="Why it trades nothing but gold">
                <p>
                  Over the past year gold travelled about four times as far in a normal day as the
                  biggest currency pairs. That gives a trade room to reach its target. It also means
                  losses arrive faster, which is why every trade opens with a stop.
                </p>
                <p>
                  We ran the same bot on EURUSD, GBPUSD and USDJPY. It lost money on all three, so it
                  trades gold and leaves the rest alone.
                </p>
              </Intro>
            </div>
            <DailyRange />
          </div>
        </Band>

        {/* ---------------- Discipline ---------------- */}
        <Band sunk>
          <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
            <Intro title="It takes the trade you would talk yourself out of">
              <p>
                After two losses it is hard to take the third trade. After three it is tempting to
                double it. The bot does neither.
              </p>
            </Intro>
            <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
              {calm.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-lg font-semibold">{k}</dt>
                  <dd className="mt-2 leading-relaxed text-soft">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Band>

        {/* ---------------- Warnings ---------------- */}
        <Band>
          <div className="grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-20">
            <Heading>Walk away from any EA that</Heading>
            <dl className="divide-y divide-line border-y border-line">
              {warnings.map(([k, v]) => (
                <div key={k} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[13.75rem_1fr]">
                  <dt className="text-lg font-semibold">{k}</dt>
                  <dd className="leading-relaxed text-soft">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Band>

        {/* ---------------- How it was built ---------------- */}
        <Band sunk>
          <Heading>Built in three steps</Heading>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s}>
                <span className="figure text-[2.75rem] text-faint">{i + 1}</span>
                <p className="mt-3 text-lg leading-relaxed">{s}</p>
              </li>
            ))}
          </ol>
          <div className="mt-16 grid gap-6 border-t border-line pt-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
            <h3 className="display text-[1.75rem] sm:text-[2rem]">Run it on a demo account first</h3>
            <p className="text-lg leading-relaxed text-soft">
              Let it run for a few weeks on live prices with play money. Look at the losing days as
              closely as the good ones. When you go live, start small.
            </p>
          </div>
        </Band>

        <OrderBox />

        {/* ---------------- Compatibility ---------------- */}
        <section className="wrap -mt-8 grid gap-10 pb-20 sm:-mt-12 sm:pb-28 md:grid-cols-2 md:gap-20">
          <div>
            <h2 className="text-lg font-semibold">Works on Windows and macOS</h2>
            <p className="mt-2 leading-relaxed text-soft">
              <span>MetaTrader 5 has to stay open while the bot trades. If you do not want to leave your computer on, run it on a </span>
              <Link to="/services/trading-vps" className="link">
                trading VPS
              </Link>
            </p>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Works with MetaTrader 5</h2>
            <p className="mt-2 leading-relaxed text-soft">
              Use any broker that offers gold on an MT5 hedging account. Netting accounts and
              MetaTrader 4 are not supported.
            </p>
          </div>
        </section>

        {/* ---------------- Other products ---------------- */}
        <Band sunk>
          <Heading>Other bots from TradeFx</Heading>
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
      </main>

      <SiteFooter />
    </div>
  );
}
