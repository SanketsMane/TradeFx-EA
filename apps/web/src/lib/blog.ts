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
      'A practical checklist for buying a gold (XAUUSD) EA on MetaTrader 5: the claims to distrust, the risk controls that matter, and how to test one before you pay.',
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
      'Smart Money Concepts, Inner Circle Trader and Candle Range Theory in plain terms — and how an automated EA applies them to XAUUSD on MetaTrader 5.',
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
  {
    slug: 'drawdown-not-win-rate',
    title: 'Drawdown, not win rate: the number that decides if a gold EA survives',
    pageTitle: 'Drawdown vs Win Rate: Judging a Gold EA on MT5',
    metaDescription:
      'Why win rate is the wrong way to judge a gold EA, and how drawdown, payoff ratio and the worst single loss actually decide whether an account survives.',
    blurb:
      'Two EAs can both tell the truth and end in opposite places. The difference is drawdown and the worst loss — not how often they win.',
    datePublished: '2026-12-16',
    readingMinutes: 7,
    category: 'Risk',
    intro: [
      'Two gold EAs can both be telling the truth and still lead to opposite outcomes. One wins 85% of its trades and quietly empties the account; the other wins a little over half and compounds. The difference is never the win rate on its own — it is what happens on the trades that lose.',
      'If you take one habit from this page, make it this: judge a gold Expert Advisor by its drawdown and its worst single loss, not by how often it is right.',
    ],
    sections: [
      {
        heading: 'A high win rate can hide all of the risk',
        body: [
          'Winning often is easy to engineer. Remove the stop loss and let losers run until they come back, or set the target a few points away, and the large majority of trades will close green. The equity curve looks like a staircase — until the one position that never recovers takes the account with it.',
          'That is why a win rate quoted on its own tells you almost nothing. A strategy that wins 55% at a 1:2 risk-to-reward ratio can be far more durable than one that wins 90% with an open-ended loss hiding in the other 10%.',
        ],
      },
      {
        heading: 'Payoff ratio: the number the ad leaves out',
        body: [
          'Payoff ratio is the average win divided by the average loss. It is what turns a win rate into an outcome. Pair the two and you can see at a glance whether a strategy can work: a high win rate with a tiny payoff ratio means the rare losses are far larger than the frequent wins, and a few of them erase a long green streak.',
          'A simple way to sanity-check any EA: multiply its win rate by its average win, and its loss rate by its average loss. If the second number is close to or bigger than the first, the strategy is not making money regardless of how often it wins.',
        ],
      },
      {
        heading: 'Maximum drawdown is the real stress test',
        body: [
          'Maximum drawdown is the deepest peak-to-trough fall in the account over the test period. It answers the only question that matters when a bad run arrives: how much of your money disappears before the strategy recovers, and could you stay in the trade — financially and emotionally — while it did?',
          'A strategy with a shallow drawdown and a modest return is usually a better thing to own than one with a spectacular return and a drawdown that would have liquidated you halfway through. You cannot earn the back half of a curve you were stopped out of.',
        ],
      },
      {
        heading: 'How risk controls keep drawdown shallow',
        bullets: [
          'A hard stop loss on every position, decided before the trade opens.',
          'A daily loss limit that halts new trades once the day turns bad, so one session cannot spiral.',
          'A drawdown ceiling that closes everything and stands down, instead of averaging deeper into a loss.',
          'No martingale or grid that increases size after a loss — the mechanism that makes a curve look smooth right up until it is gone.',
          'A cap on how much open risk and how many correlated positions can be live at once, so several trades do not all lose together.',
        ],
      },
      {
        heading: 'What to ask a seller',
        table: {
          head: ['Question', 'A good answer looks like'],
          rows: [
            ['What is the maximum drawdown?', 'A specific percentage over a named multi-year period, including the bad months.'],
            ['What is the worst single loss?', 'A hard figure, because every position has a stop.'],
            ['What is the payoff ratio?', 'Average win vs average loss, quoted alongside the win rate — not instead of it.'],
            ['What happens after a losing streak?', 'The size stays the same or shrinks — never doubles.'],
            ['Can I verify it myself?', 'Yes: run it in the Strategy Tester on your own broker’s history.'],
          ],
        },
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'Drawdown is measured on the past. The future can always be worse than the worst stretch in any backtest, because the worst stretch has not happened yet. Treat a historical drawdown as a floor for what to expect, never a ceiling, and size your account so you could sit through roughly twice it.',
    },
    faqs: [
      {
        q: 'What counts as a good maximum drawdown for a gold EA?',
        a: 'There is no universal number, because it depends on your return target and how much you fund. The useful rule is relative: lower is better for the same return, and you should be able to survive, financially and emotionally, roughly double the worst drawdown a strategy has ever shown.',
      },
      {
        q: 'Is a ninety-percent win rate a bad sign?',
        a: 'Not by itself — but it is a reason to look harder, not to relax. Ask what the average loss is next to the average win. A very high win rate paired with large, rare losses is the classic shape of a strategy that looks safe and is not.',
      },
      {
        q: 'Can an EA avoid drawdown entirely?',
        a: 'No. Any strategy that takes real trades will have losing runs and therefore drawdown. An EA that appears never to draw down is usually hiding losses in open positions without stops, which is far more dangerous than the drawdown it seems to avoid.',
      },
    ],
    related: [
      { label: 'How to choose a gold EA', path: '/blog/how-to-choose-a-gold-ea-for-mt5' },
      { label: 'Backtesting approach', path: '/backtest' },
      { label: 'See TradeFx Investor', path: '/products/investor' },
    ],
  },
  {
    slug: 'what-a-regime-filter-does',
    title: 'What a regime filter does for a gold trading strategy',
    pageTitle: 'Regime Filters Explained: Trend vs Range for Gold EAs',
    metaDescription:
      'A plain explanation of what a regime filter is, how it tells a trending market from a ranging one, and why it mostly works by keeping an EA out of trades.',
    blurb:
      'The least glamorous part of an automated strategy, and one of the most important: deciding what kind of market it is in, and whether to trade at all.',
    datePublished: '2026-12-16',
    readingMinutes: 6,
    category: 'How it works',
    intro: [
      'Most gold strategies are built for one kind of market. A breakout method thrives when gold trends and bleeds when it chops sideways; a mean-reversion method does the opposite. A regime filter is the part of an EA that decides which kind of market it is in right now — and, just as often, decides not to trade at all.',
      'It is one of the least glamorous pieces of an automated strategy and one of the most decisive. Here is what it actually does and what it costs.',
    ],
    sections: [
      {
        heading: 'Trending versus ranging: two markets, one symbol',
        body: [
          'Over a day, gold switches between two behaviours. In a trend, price moves in one direction and pullbacks are shallow — the environment a breakout or trend-following rule is designed for. In a range, price oscillates around a level and breakouts fail — the environment that rewards fading extremes and punishes chasing them.',
          'The same signal that is an edge in one regime is a steady loss in the other. A strategy with no regime awareness takes both and lets the market decide which half of the year it gets paid for.',
        ],
      },
      {
        heading: 'How a regime filter measures the market',
        body: [
          'No single indicator names the regime perfectly, so a filter usually combines a few readings of the same underlying question — is price going somewhere, or just moving?',
        ],
        bullets: [
          'Trend strength, often via ADX or a directional-movement reading, to separate a directional market from a flat one.',
          'An efficiency ratio — how much net distance price covered versus the total path it took — which is high in a clean trend and low in chop.',
          'Volatility, usually via ATR, to tell an orderly move from a violent one and to size stops to current conditions.',
          'An over-extension check, so the EA does not buy into a move that has already run several ATRs past its mean and is due to snap back.',
        ],
      },
      {
        heading: 'Gating: trading less, on purpose',
        body: [
          'Once the filter has a read on the regime, it gates the strategy: it allows entries only when conditions suit the edge, and otherwise stands aside. The counter-intuitive part is that a good regime filter spends most of its time saying no. Its value shows up not as extra winning trades but as the losing trades it never takes.',
          'That is also why a regime filter is best judged by its effect on drawdown rather than on win rate. Keeping a trend strategy out of a choppy week does not add a win — it removes a cluster of small losses that would otherwise have stacked up.',
        ],
      },
      {
        heading: 'The cost: fewer trades, and missed moves',
        body: [
          'Filtering is not free. A stricter filter means fewer trades, longer quiet spells, and the occasional good move skipped because the regime reading had not caught up yet. Regimes also do not change on a clean line — there is always a grey zone around the turn where the filter is most likely to be wrong, either holding back at the start of a real trend or letting one last trade through as a trend dies.',
          'The honest trade-off is calmer equity and shallower drawdown in exchange for giving up some of the upside of trading everything. For most people running a gold EA on real money, that is the right side of the deal — but it is a deal, not a free upgrade.',
        ],
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'A regime filter is a probability tool, not a switch that is always right. It will sometimes keep the EA out of a strong move and sometimes wave through a trade just as the regime turns. It reduces trading in the wrong conditions; it does not eliminate bad trades, and it cannot see a regime change before price reveals it.',
    },
    faqs: [
      {
        q: 'Does a regime filter improve the win rate?',
        a: 'Sometimes, because avoiding hostile conditions removes some losing trades. But its main job is to make the equity curve calmer and the drawdown shallower. Judge it by drawdown, not by a bump in win rate.',
      },
      {
        q: 'Which indicator detects the regime best?',
        a: 'None on its own. ADX, an efficiency ratio and ATR each capture part of the picture, which is why filters tend to combine them. Treat any claim of a single perfect regime indicator with suspicion.',
      },
      {
        q: 'Can I turn the regime filter off?',
        a: 'On some EAs, yes. Turning it off usually means more trades and a deeper drawdown, because the strategy then trades in the conditions it was being kept out of. If you do experiment, do it on a demo and watch the drawdown, not the trade count.',
      },
    ],
    related: [
      { label: 'SMC, ICT and CRT explained', path: '/blog/smc-ict-crt-explained' },
      { label: 'Backtesting approach', path: '/backtest' },
      { label: 'See TradeFx Investor', path: '/products/investor' },
    ],
  },
  {
    slug: 'reading-an-mt5-strategy-tester-report',
    title: 'Reading an MT5 Strategy Tester report without fooling yourself',
    pageTitle: 'How to Read an MT5 Strategy Tester Report (Honestly)',
    metaDescription:
      'Which numbers in a MetaTrader 5 Strategy Tester report matter, which ones mislead, and why in-sample profit means little without out-of-sample proof.',
    blurb:
      'A good-looking backtest is the easiest thing in this business to manufacture. Knowing which figures matter — and which lie — is most of the skill.',
    datePublished: '2026-12-16',
    readingMinutes: 8,
    category: 'Testing',
    intro: [
      'MetaTrader 5’s Strategy Tester will run almost any EA over years of history in minutes and hand you a report full of numbers. Most of those numbers can be gamed, and a flattering report is the easiest thing in this business to produce. Knowing which figures matter — and which mislead — is most of the skill.',
      'This is how we read a Strategy Tester report, including our own, before trusting a word of it.',
    ],
    sections: [
      {
        heading: 'Start with the data, before any profit figure',
        body: [
          'A report is only as good as the history it ran on. Check the modelling mode first: "Every tick based on real ticks" is the one to trust for a strategy that reacts intraday, while "Open prices only" is a quick sanity check that can hide how a trade behaved inside the bar. Check that the spread used was realistic for your broker and not a flat, optimistic value.',
          'If the modelling quality is low or the spread is unrealistic, nothing below it is worth reading. Fix the inputs and run it again.',
        ],
      },
      {
        heading: 'The figures that matter',
        bullets: [
          'Maximum drawdown, in percent — the deepest fall the account took, and the first thing to look at.',
          'Profit factor — gross profit divided by gross loss; comfortably above 1 with a sensible drawdown is the shape you want.',
          'Recovery factor — net profit relative to the maximum drawdown, i.e. how hard the account worked for the risk it took.',
          'Number of trades — enough to be meaningful; a handful of trades over years proves nothing either way.',
          'Longest losing streak, in trades and in money — the stretch you would actually have had to sit through.',
        ],
      },
      {
        heading: 'The figures that mislead',
        body: [
          'Net profit on its own is the number most likely to fool you, because it says nothing about the risk taken to earn it. A huge profit with a huge drawdown is not a good result; it is a leveraged gamble that happened to land in the test window.',
          'Win rate misleads for the reasons covered in our drawdown piece. And a beautiful curve over a single window usually means the settings were tuned to that window — which tells you the window was chosen well, not that the strategy works.',
        ],
      },
      {
        heading: 'In-sample versus out-of-sample',
        body: [
          'The single most important discipline is to separate the data you tuned on from the data you tested on. Optimise the settings on one span of history (in-sample), then run those exact settings, unchanged, on a later span the optimiser never saw (out-of-sample). A strategy that holds up on data it was not fitted to is worth something; one that only shines on the data it was tuned on has been curve-fit.',
          'Walk-forward testing formalises this: optimise, validate on the next unseen window, roll forward, repeat. It is slower and far less flattering than a single optimised run — which is exactly why it is more honest.',
        ],
      },
      {
        heading: 'A reading checklist',
        table: {
          head: ['Check', 'Pass condition'],
          rows: [
            ['Modelling', 'Every tick / real ticks, with a realistic spread'],
            ['Sample size', 'Enough trades across varied market conditions'],
            ['Drawdown', 'A depth you could fund and sit through'],
            ['Out-of-sample', 'Holds up on data the settings never saw'],
            ['Losing streak', 'Survivable in both trades and money'],
          ],
        },
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'Even a clean, out-of-sample backtest is not a forward guarantee. Live spread, slippage, execution speed and your own broker’s quotes all differ from the tester, and the market has not shown you its next bad stretch yet. A good backtest is a reason to move to a demo account, never a reason to skip it.',
    },
    faqs: [
      {
        q: 'What modelling quality should I accept?',
        a: 'For anything that trades intraday, use "Every tick based on real ticks". "Open prices only" is fine for a first sanity check but hides what happened inside each bar, so never judge a final result on it.',
      },
      {
        q: 'How many trades make a backtest trustworthy?',
        a: 'Enough that a few lucky or unlucky trades cannot swing the outcome, across different market conditions. There is no magic number, but a result built on a handful of trades proves nothing, however good it looks.',
      },
      {
        q: 'Does a profitable backtest mean the EA will be profitable?',
        a: 'No. A sound backtest is necessary but not sufficient. It rules an EA out if it fails, but passing only earns it the right to be tested on a demo account with live execution before any real money.',
      },
    ],
    related: [
      { label: 'Our backtesting approach', path: '/backtest' },
      { label: 'How to choose a gold EA', path: '/blog/how-to-choose-a-gold-ea-for-mt5' },
      { label: 'Compare the EAs', path: '/products/compare' },
    ],
  },
  {
    slug: 'choosing-a-broker-for-a-gold-ea',
    title: 'Choosing a broker for a gold EA: spreads, execution and the fine print',
    pageTitle: 'Choosing a Broker for a Gold EA (MT5): What Matters',
    metaDescription:
      'How your broker decides what a gold EA actually earns: XAUUSD spread and commission, execution model, symbol specs, and the fine print that can break a strategy.',
    blurb:
      'The same EA on two brokers can behave like two different strategies. Here is what to check before you point one at an account.',
    datePublished: '2026-12-16',
    readingMinutes: 7,
    category: 'Buying guide',
    intro: [
      'A gold EA does not trade in a vacuum — it trades through your broker. The spread it pays, the speed of its fills and the exact specification of the gold symbol are all set by the broker, not the software. Run the same EA on two different accounts and it can behave like two different strategies.',
      'None of this is visible in a backtest run on default settings. These are the things to check on a real account, before you let an EA anywhere near it.',
    ],
    sections: [
      {
        heading: 'The EA is only as good as the fill',
        body: [
          'Every trade pays the spread, and many accounts also pay a commission per lot. On gold that cost is not small, and it lands on every single trade — so a strategy that looks profitable at a tight spread can be break-even or worse at a wide one. The effect is harshest on short-target strategies, where the spread is a large share of the move being captured.',
          'When you compare brokers, compare the all-in cost: the typical gold spread during the hours you actually trade, plus any commission, converted to the same unit. A headline "zero spread" account with a heavy commission is not automatically cheaper than a raw-spread one — do the arithmetic for the way your EA trades.',
        ],
      },
      {
        heading: 'Execution model: how orders actually fill',
        body: [
          'Two accounts can quote the same spread and still fill very differently. What matters is how the broker handles an order under pressure: whether you get the price you asked for, a worse one (slippage), or a rejection and requote. Around fast gold moves, a broker that slips or requotes can turn a planned risk into a much larger one.',
          'Ask how the account executes, and whether partial fills and slippage are normal. Then watch it on a demo during a busy session — a broker’s behaviour when gold is moving tells you more than any marketing page about its execution.',
        ],
      },
      {
        heading: 'Read the gold symbol’s specification',
        bullets: [
          'The exact symbol name — gold appears as XAUUSD, GOLD, XAUUSD+, XAUUSD.m and more; an EA bound to one name will not trade another.',
          'Contract size and minimum lot, which set how small a position you can actually open on your account size.',
          'The broker’s stops level — the minimum distance a stop or target must sit from price, which a tight-stop strategy can run into.',
          'Swap (overnight financing), which quietly adds up for any strategy that holds positions past the daily rollover.',
        ],
      },
      {
        heading: 'The fine print that can break a strategy',
        body: [
          'Some accounts restrict exactly the behaviour an EA relies on. Check that automated trading is permitted, that short-horizon trading is allowed if your EA works that way, and that there is no minimum holding time or limit on orders per minute. Confirm the leverage available on gold, and note the broker’s daily rollover time, because it moves with the server’s time zone and decides when spreads widen and swaps are charged.',
          'These terms are rarely front and centre, and they are exactly the ones that cause an EA to under-perform its backtest for reasons that have nothing to do with the strategy.',
        ],
      },
      {
        heading: 'A broker checklist',
        table: {
          head: ['Check', 'Why it matters'],
          rows: [
            ['All-in cost on gold', 'Spread plus commission hits every trade; small targets suffer most.'],
            ['Execution under load', 'Slippage and requotes turn planned risk into real risk in fast moves.'],
            ['Gold symbol spec', 'Name, contract size, min lot and stops level must fit your EA and account.'],
            ['Automation terms', 'EAs and short-horizon trading must be explicitly allowed.'],
            ['Rollover time & swap', 'Sets when spreads widen and what holding overnight costs.'],
          ],
        },
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'A good broker lowers costs and friction; it cannot make a losing strategy win. And because every broker quotes gold slightly differently, results on one account never transfer exactly to another. Whatever a broker looks like on paper, the only proof is your own EA running on a demo of that specific account.',
    },
    faqs: [
      {
        q: 'Is an ECN account always better for a gold EA?',
        a: 'Not always. A raw-spread ECN account with commission is usually better for short-target strategies, where the spread dominates. For a strategy that holds longer, a standard account can be fine. Compare the all-in cost for the way your EA actually trades, rather than following a label.',
      },
      {
        q: 'Does changing broker change how the EA performs?',
        a: 'It can, noticeably. Different spread, execution and symbol specs all feed into the result, which is why the same EA can look better on one broker than another. Treat a broker switch as a change worth re-testing on a demo, not a neutral move.',
      },
      {
        q: 'Should I demo on the exact account I plan to use?',
        a: 'Yes. A demo on the same broker and account type is the only way to see that broker’s real spread, execution and gold symbol before committing money. A demo elsewhere, or a backtest on default settings, will not show it.',
      },
    ],
    related: [
      { label: 'Supported brokers', path: '/supported-brokers' },
      { label: 'Gold scalping on MT5', path: '/guides/gold-scalping-ea-mt5' },
      { label: 'See TradeFx Investor', path: '/products/investor' },
    ],
  },
  {
    slug: 'gold-news-and-rollover-risk',
    title: 'News and rollover: the two windows that catch gold EAs out',
    pageTitle: 'Gold EA Risk: Trading Through News and Rollover',
    metaDescription:
      'Why gold EAs are most exposed around high-impact US news and the daily rollover, what a sensible EA does about it, and how to protect an EA that has no news filter.',
    blurb:
      'Most of a gold EA’s worst trades cluster in two predictable windows. Knowing them is half of avoiding them.',
    datePublished: '2026-12-16',
    readingMinutes: 7,
    category: 'Risk',
    intro: [
      'If you watch where a gold EA takes its ugliest trades, they tend to cluster in two predictable windows: the minutes around high-impact US news, and the daily rollover. Both are moments when the market a backtest assumed — steady spread, orderly price — simply stops being true.',
      'Neither window is a mystery. Knowing when they are, and what an EA should do about them, is most of the way to avoiding the trades that happen in them.',
    ],
    sections: [
      {
        heading: 'Why gold reacts so hard to US news',
        body: [
          'Gold is priced in dollars and trades as a haven, so it moves violently on anything that shifts the outlook for US rates and the dollar — the monthly jobs report, inflation releases, and central-bank decisions above all. In the seconds around those releases, price can gap, the spread can widen to several times its normal size, and a stop can fill far from where it was set.',
          'For an automated strategy this is the worst kind of moment: the EA reacts to a price that is already stale, enters into a spread that eats the trade, or has its stop jumped. The damage is not that the EA was wrong about direction — it is that the market was briefly untradeable.',
        ],
      },
      {
        heading: 'The rollover window',
        body: [
          'Once a day, at the broker’s server rollover, the trading day rolls over. Liquidity thins out, spreads on gold widen — sometimes dramatically — and swap is charged on positions held through it. An EA that places or manages trades through this window can pay a spread far wider than the one it was designed around, for no edge in return.',
          'The exact clock time of rollover depends on the broker’s server time zone, which is why it is worth confirming per account rather than assuming. The behaviour, though, is the same everywhere: a short, thin, expensive window that rewards sitting still.',
        ],
      },
      {
        heading: 'What a sensible EA does about it',
        bullets: [
          'A news filter that pauses new entries around scheduled high-impact US releases.',
          'A spread filter that refuses to open a trade when the spread is abnormally wide — the automatic defence for both windows.',
          'An optional pause around the daily rollover, so the EA does not trade into the thin, wide-spread window.',
          'Stops that are already in place before any of this, so a position is never left unprotected when liquidity vanishes.',
        ],
      },
      {
        heading: 'If your EA has no news filter',
        body: [
          'Plenty of EAs do not filter news, and you can still manage the risk by hand. Keep an economic calendar for high-impact US events, and either pause the EA or flatten open gold positions ahead of the big ones — the jobs report, inflation prints and rate decisions are the obvious candidates. At minimum, avoid starting a fresh EA or adding size right before a known release.',
          'A spread filter is the single most useful setting here even if the EA has nothing else, because both the news and rollover windows announce themselves the same way: the spread blows out. An EA that simply declines to trade a wide spread sidesteps most of the damage without needing to know why the spread is wide.',
        ],
      },
    ],
    caveat: {
      title: 'The honest limitation',
      body:
        'A news filter and a spread filter reduce exposure to these windows; they do not remove market risk. Gold also gaps on unscheduled events a calendar cannot predict — a headline over the weekend, a surprise statement — and no filter can pause for something it did not see coming. The protection is real, but it is a reduction in risk, not a guarantee against it.',
    },
    faqs: [
      {
        q: 'Should I turn the EA off during the US jobs report?',
        a: 'Pausing new entries around the biggest scheduled releases is a reasonable, conservative habit, especially if your EA has no news filter. Keep stops on any open positions regardless, since the risk around those events is the spread and the gap, not the direction.',
      },
      {
        q: 'What is rollover and why do spreads widen there?',
        a: 'Rollover is the point each day when the broker closes one trading day and opens the next, charging swap on positions held through it. Liquidity is thin at that time, so spreads on gold widen. It is a short, predictable window worth not trading into.',
      },
      {
        q: 'Does a news filter make an EA safe?',
        a: 'Safer, not safe. It avoids the scheduled events it knows about, but it cannot see unscheduled shocks or weekend gaps, and it does not change the strategy’s ordinary market risk. Treat it as one layer of protection among several, not a shield.',
      },
    ],
    related: [
      { label: 'Run an MT5 EA safely', path: '/blog/run-an-mt5-expert-advisor-safely' },
      { label: 'Supported brokers', path: '/supported-brokers' },
      { label: 'See TradeFx Investor', path: '/products/investor' },
    ],
  },
];

export function postBySlug(slug: string | undefined): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}
