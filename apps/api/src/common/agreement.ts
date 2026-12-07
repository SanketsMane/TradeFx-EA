/**
 * The EA User Agreement & Risk Disclosure every customer must accept before
 * downloading any licence file. This is the single source of truth — the portal
 * renders exactly these clauses, and acceptances are recorded against VERSION.
 *
 * To change the agreement: edit the text and BUMP `AGREEMENT_VERSION`. Every
 * customer is then required to accept the new version before downloading again,
 * and the admin Agreements list shows which version each person signed.
 */
export const AGREEMENT_VERSION = '1.0';

export const AGREEMENT_TITLE = 'TradeFx Expert Advisor — User Agreement & Risk Disclosure';

export const AGREEMENT_CLAUSES: string[] = [
  'No guarantees. TradeFx makes no guarantee of profit, income, fund safety, or any fixed or minimum capital gain, and makes no claims of returns of any kind.',
  'Trading risk. Trading forex and gold (XAUUSD) on margin carries a high level of risk and can result in the loss of some or all of your capital. Past, demo, and backtest results do not indicate future results.',
  'Two-month evaluation. I will run the Expert Advisor on a demo account for at least two (2) months and review its performance before using it with real funds.',
  'My decisions. I alone am responsible for my broker, account, settings, risk settings, and the funds I choose to trade. TradeFx does not manage my account or my money.',
  'Not financial advice. The Expert Advisor and all materials are software and educational tools, not financial, investment, or tax advice.',
  'As-is software. The software is provided "as is" without warranties of any kind. TradeFx is not liable for any losses, damages, or costs arising from its use.',
  'Risk capital only. I will only trade with money I can afford to lose.',
];
