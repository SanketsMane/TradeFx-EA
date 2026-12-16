/**
 * Blog posts — marketing/SEO content, kept as data so the page template stays
 * one file and the prerenderer + sitemap pick new posts up from this list.
 *
 * Same two non-negotiable rules as the guides (see lib/guides.ts):
 *  1. No performance figures (win rates, returns, equity curves) unless they
 *     link to a verified, third-party track record. This market screens hard
 *     for overclaiming.
 *  2. Every post states a real limitation. A page that only sells reads like
 *     the scams it sits beside in the search results.
 */
export interface BlogSection {
  heading: string;
  body?: string[];
  bullets?: string[];
  table?: { head: string[]; rows: string[][] };
}

export interface BlogPost {
  slug: string;
  /** The <h1>. */
  title: string;
  /** SEO <title>, without the brand suffix. */
  pageTitle: string;
  metaDescription: string;
  /** One-line summary for the index + meta. */
  blurb: string;
  /** ISO date (YYYY-MM-DD). */
  datePublished: string;
  dateModified?: string;
  readingMinutes: number;
  /** Short tag shown on the index, e.g. "Buying guide". */
  category: string;
  intro: string[];
  sections: BlogSection[];
  caveat: { title: string; body: string };
  faqs: { q: string; a: string }[];
  related: { label: string; path: string }[];
}

export const posts: BlogPost[] = [
  {
    slug: 'how-to-choose-a-gold-ea-for-mt5',
    title: 'How to choose a gold EA for MT5 without getting burned',
    pageTitle: 'How to Choose a Gold EA for MT5 (Buyer’s Checklist)',
    metaDescription:
      'A practical checklist for buying a gold (XAUUSD) Expert Advisor on MetaTrader 5: the claims to distrust, the risk controls that matter, and how to test one before you pay.',
    blurb:
      'The claims to distrust, the risk controls that actually matter, and how to test a gold EA before you spend a rupee.',
    datePublished: '2026-12-15',
    readingMinutes: 7,
    category: 'Buying guide',
    intro: [
      'Search "gold EA" and you get a wall of screenshots: smooth equity curves, four-figure daily profits, a "ninety-percent win rate". Most of it is survivorship and hindsight. A gold Expert Advisor can be a serious tool, but the way these are marketed trains buyers to look at exactly the wrong things.',
      'This is the checklist we would use to judge any gold EA on MetaTrader 5 — including our own. None of it requires you to trust a seller’s word.',
    ],
    sections: [
      {
        heading: 'Win rate is the most misleading number in the ad',
        body: [
          'A high win rate is easy to manufacture: run every position without a stop loss, or move the target very close, and most trades close green. The account still blows up on the one trade that never comes back. A strategy that wins 60% at 1:2 risk-to-reward is worth far more than one that wins 90% with an open-ended loss.',
          'So the first question is never "how often does it win?" It is "how big is the worst loss, and is there a hard stop on every trade?" If a seller leads with win rate and goes quiet on drawdown, that is the answer.',
        ],
      },
      {
        heading: 'The risk controls that actually matter',
        bullets: [
          'A stop loss on every position, set before the trade opens — not a mental one.',
          'A daily loss limit that stops new trades for the day once it is hit.',
          'A drawdown ceiling that closes everything and stands down, rather than averaging into a loss.',
          'No martingale or grid recovery that doubles size after a loss — it looks smooth until the run that empties the account.',
          'A spread/slippage filter, because gold spreads widen hard around rollover and news.',
        ],
      },
      {
        heading: 'Backtests: what makes one worth reading',
        body: [
          'A backtest is evidence only if it includes the bad stretches. Ask for a multi-year test that shows the losing months, run on real-tick data, with the broker’s own spread. A curve that only goes up, over a cherry-picked window, tells you the seller chose the window — not that the strategy works.',
          'Better still, run it yourself. Any honest MT5 EA will run in the Strategy Tester so you can see its behaviour on your own broker’s history before you pay. If it cannot be tested, that is a red flag on its own.',
        ],
      },
      {
        heading: 'Where the money sits, and who can touch it',
        body: [
          'A gold EA should trade on your own broker account, in your name. You fund it, you can withdraw it, and the software only places orders. Be wary of anything that asks you to deposit into a pool, or that promises a fixed monthly return — nobody can promise what gold will do next month.',
        ],
      },
      {
        heading: 'A quick buyer’s checklist',
        table: {
          head: ['Check', 'Good sign', 'Walk away if'],
          rows: [
            ['Stop loss', 'On every trade, set up front', 'Relies on win rate, no hard stop'],
            ['Recovery logic', 'None / fixed risk per trade', 'Martingale or grid after a loss'],
            ['Backtest', 'Multi-year, losing months shown', 'Short window, winners only'],
            ['Testing', 'Runs in the MT5 Strategy Tester', 'Cannot be tested before paying'],
            ['Funds', 'Your own broker account', 'Deposit into a pool / guaranteed return'],
          ],
        },
      },
      {
        heading: 'How TradeFx Investor lines up against this',
        body: [
          'We built TradeFx Investor for exactly this scrutiny. It trades XAUUSD on MetaTrader 5, puts a stop loss and a target on every trade, and enforces daily-loss and drawdown limits. It runs in your own MetaTrader 5 on your own broker account, and it runs in the Strategy Tester without a licence so you can judge it yourself first. Our published backtest spans 2022–2026 and leaves the losing months in.',
          'It is also now listed on the MQL5 Market, where MetaQuotes verifies the vendor and the product. That does not make it the right EA for everyone — but every claim on this page is one you can check.',
        ],
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'No gold EA, ours included, removes the risk of trading a leveraged, volatile instrument. A backtest is prepared with hindsight and will not perfectly predict live results. Only trade with money you can afford to lose, and judge any EA on a demo account first.',
    },
    faqs: [
      {
        q: 'Is a higher win rate always better?',
        a: 'No. Win rate means nothing without the size of the average loss. A strategy with a hard stop and a 1:2 reward can beat a 90%-win strategy whose losses are open-ended. Always look at drawdown alongside win rate.',
      },
      {
        q: 'Can I test a gold EA before buying?',
        a: 'You should. A legitimate MT5 EA runs in the Strategy Tester so you can see it on your own broker’s history, and ideally on a demo account with a licence, before any real money is involved.',
      },
      {
        q: 'Does trading gold with an EA guarantee profit?',
        a: 'No, and any seller who says so is lying. Gold is volatile and leveraged. A good EA manages risk and removes emotion; it does not remove the possibility of loss.',
      },
    ],
    related: [
      { label: 'See TradeFx Investor', path: '/products/investor' },
      { label: 'The backtest, losing months included', path: '/backtest' },
      { label: 'Gold scalping on MT5: what matters', path: '/guides/gold-scalping-ea-mt5' },
    ],
  },
  {
    slug: 'smc-ict-crt-explained',
    title: 'SMC, ICT and CRT: how a bot reads the gold chart',
    pageTitle: 'SMC, ICT and CRT Explained — How an EA Reads Gold',
    metaDescription:
      'Smart Money Concepts, Inner Circle Trader and Candle Range Theory, explained in plain terms — and how an automated Expert Advisor applies them to XAUUSD on MetaTrader 5.',
    blurb:
      'Smart Money Concepts, Inner Circle Trader and Candle Range Theory in plain terms — and how a bot uses them on gold.',
    datePublished: '2026-12-15',
    readingMinutes: 8,
    category: 'How it works',
    intro: [
      'SMC, ICT and CRT are three of the most-searched trading frameworks in the gold community, and three of the most mystified. Stripped of the jargon, they are all answering the same question: where did large orders get filled, and where are the stops that the next move will run?',
      'Here is what each one actually means, and how an Expert Advisor can apply their rules to XAUUSD without you drawing a single line on the chart.',
    ],
    sections: [
      {
        heading: 'Smart Money Concepts (SMC)',
        body: [
          'SMC reads price as a story of liquidity. Big participants cannot fill a large order at one price without moving the market, so they accumulate where lots of stop orders rest — typically just beyond an obvious high or low. SMC traders look for that "sweep" of liquidity, then a shift in market structure that says the move has turned.',
          'The practical signals are a break of structure (price making a higher high or lower low that breaks the prior swing), order blocks (the last candle before a strong move), and fair value gaps (an imbalance price often returns to fill). A bot can detect all three mechanically from the candles.',
        ],
      },
      {
        heading: 'Inner Circle Trader (ICT)',
        body: [
          'ICT is a large body of concepts built on the same liquidity idea, with a strong focus on time. ICT "killzones" are the windows — around the London and New York opens — when gold tends to make its decisive moves. The thinking is that a setup is worth more when it appears during the session that usually drives the day.',
          'For an automated system, the useful part of ICT is this pairing of a structural setup with a time filter: take the trade when the chart and the clock agree, and stand aside when they do not.',
        ],
      },
      {
        heading: 'Candle Range Theory (CRT)',
        body: [
          'CRT is the simplest of the three. It treats a single higher-timeframe candle as a range: price sets a high and a low, then spends the next candles reacting to those edges — sweeping one side, then rotating to the other. Entries come from how price behaves at the edge of that range rather than from an indicator.',
          'Because CRT is defined by candle highs, lows and closes, it translates cleanly into code: the rules are arithmetic on the bars, not a judgement call.',
        ],
      },
      {
        heading: 'Why automate them',
        bullets: [
          'The rules are mechanical — stops swept, structure broken, a gap filled — which is exactly what software is good at spotting on every candle, all day.',
          'A bot does not get tired at 3am or revenge-trade after a loss, the two places discretionary traders leak money.',
          'The exit is decided before entry, on both sides, so the plan does not change mid-trade.',
        ],
      },
      {
        heading: 'How TradeFx Investor uses all three',
        body: [
          'TradeFx Investor runs 13 strategies on XAUUSD that share one risk limit, built on these three frameworks. Some look for an SMC break-of-structure after a liquidity sweep; some only act inside an ICT killzone; some trade a CRT range. An AI layer sizes each trade by how strong the setup is, and every trade carries a stop and a target.',
          'You can watch which strategy opened each trade on a panel on your own chart, and switch any of them off. The point of the frameworks is not mystique — it is a set of rules clear enough to code, test, and audit.',
        ],
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'SMC, ICT and CRT describe tendencies, not certainties. Liquidity gets swept and structure breaks far more often than either produces a clean, profitable move. Coding them removes emotion and fatigue; it does not turn a probabilistic edge into a guarantee.',
    },
    faqs: [
      {
        q: 'Are SMC, ICT and CRT the same thing?',
        a: 'They overlap. All three read price through liquidity — where stops rest and where large orders filled. SMC focuses on structure and order blocks, ICT adds a strong time element, and CRT reduces it to how price reacts at the edges of a single candle’s range.',
      },
      {
        q: 'Can these concepts be automated reliably?',
        a: 'The signal detection can — breaks of structure, sweeps and ranges are mechanical. What cannot be automated away is the underlying uncertainty: a valid setup still fails often, which is why risk control matters more than the pattern.',
      },
      {
        q: 'Do I need to understand them to use the bot?',
        a: 'No. TradeFx Investor applies the rules for you and labels each trade with the strategy that opened it, so you can see what it did without drawing anything yourself.',
      },
    ],
    related: [
      { label: 'See TradeFx Investor', path: '/products/investor' },
      { label: 'How to choose a gold EA', path: '/blog/how-to-choose-a-gold-ea-for-mt5' },
      { label: 'Connect an EA to your MT5', path: '/guides/connect-ea-to-mt5' },
    ],
  },
  {
    slug: 'run-an-mt5-expert-advisor-safely',
    title: 'How to run an MT5 Expert Advisor safely',
    pageTitle: 'How to Run an MT5 Expert Advisor Safely',
    metaDescription:
      'A setup guide for running an Expert Advisor on MetaTrader 5 without unforced errors: demo first, position sizing, VPS uptime, news, and the settings people get wrong.',
    blurb:
      'Demo first, sizing, uptime, news — the setup steps that keep an MT5 Expert Advisor from losing money to avoidable mistakes.',
    datePublished: '2026-12-15',
    readingMinutes: 6,
    category: 'Setup',
    intro: [
      'Most of the money lost to Expert Advisors is not lost to the strategy. It is lost to setup mistakes: oversized lots, a terminal that was asleep when a signal fired, a demo step that got skipped. None of that is hard to avoid.',
      'Here is the order we recommend for putting any EA into service on MetaTrader 5, including ours.',
    ],
    sections: [
      {
        heading: 'Run it in the Strategy Tester first',
        body: [
          'Before anything touches a live account, run the EA in the MT5 Strategy Tester over several years of your broker’s own data. You are not looking for a pretty curve — you are checking that it behaves the way the seller describes, that it respects its stop loss, and that the drawdown is one you could sit through.',
        ],
      },
      {
        heading: 'Then a demo account, at the size you plan to trade',
        body: [
          'A demo account with a real licence lets you watch the EA trade live, with live spreads, without risking money. Run it at the lot size and balance you actually intend to use — not a huge demo balance that hides how a drawdown would feel on your real account.',
        ],
      },
      {
        heading: 'Size positions to the account, not the ambition',
        bullets: [
          'Risk a small, fixed share of the balance per trade — 1% is a common starting point, not 10%.',
          'Use the EA’s own risk cap if it has one, so a single wide stop cannot take an outsized loss.',
          'Make sure a daily-loss and drawdown limit are switched on before you go live.',
        ],
      },
      {
        heading: 'Keep the terminal running — or use a VPS',
        body: [
          'An EA only trades when its terminal is on and connected. A laptop that sleeps, a home connection that drops, or a Windows update that reboots overnight will all cause missed entries or unmanaged trades. A low-latency VPS near your broker’s server keeps the terminal online 24/5, which matters for a market that trades around the clock.',
          'If you would rather not manage any of that, some EAs (including our hosted products) run on the vendor’s infrastructure instead, so there is nothing to keep alive on your own machine.',
        ],
      },
      {
        heading: 'Mind the news and the rollover',
        body: [
          'Gold moves violently around high-impact US releases and around the daily rollover, when spreads widen. A sensible EA pauses new entries through those windows. If yours has a news filter, use it; if it does not, know that those are the moments an automated strategy is most exposed.',
        ],
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'Good setup reduces unforced errors; it does not make a strategy profitable or remove market risk. Even a well-configured EA on a reliable VPS can lose money in a bad stretch. Treat the demo step as mandatory, not optional.',
    },
    faqs: [
      {
        q: 'Do I need a VPS to run an MT5 EA?',
        a: 'You need the terminal online whenever the market is open. A VPS is the reliable way to achieve that 24/5, but it is not the only way — a dedicated always-on machine works, and some EAs run on the vendor’s servers so you need no VPS at all.',
      },
      {
        q: 'How much should I risk per trade?',
        a: 'Less than feels exciting. A small fixed percentage of the balance per trade, with a daily-loss and drawdown cap, is far more survivable than sizing up to chase returns.',
      },
      {
        q: 'Should I skip the demo step if the backtest looks good?',
        a: 'No. A backtest cannot show live spread, slippage and execution on your broker. The demo step is cheap insurance against setup mistakes that a backtest cannot reveal.',
      },
    ],
    related: [
      { label: 'Connect an EA to your MT5', path: '/guides/connect-ea-to-mt5' },
      { label: 'Do you need a VPS?', path: '/guides/forex-ea-without-vps' },
      { label: 'See TradeFx Investor', path: '/products/investor' },
    ],
  },
];

export function postBySlug(slug: string | undefined): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}
