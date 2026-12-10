import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Role, UserStatus } from '@prisma/client';
import { createTransport, type Transporter } from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService, SmtpConfig } from '../settings/settings.service';
import { ResendService } from './resend.service';
import {
  eaOfflineEmail,
  eaRecoveredEmail,
  eaStrategyDecayEmail,
  executionAlertEmail,
  newQuoteAlertEmail,
  inviteEmail,
  licenseIssuedEmail,
  passwordResetLinkEmail,
  quoteAnsweredEmail,
  quoteReceivedEmail,
  resetEmail,
  vpsProvisionedEmail,
  welcomeEmail,
} from './templates';

export interface MailInput {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}

export interface MailResult {
  ok: boolean;
  message: string;
}

/** Details for a failed-execution alert email. */
export interface CopyAlertInput {
  receiverAccountId: string;
  sourceAccountId: string;
  symbol: string;
  side: string;
  lots: number | string;
  action: string;
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : 'unknown error';
}

/**
 * Outbound email.
 *
 * Two transports. Resend (HTTP API) is used whenever RESEND_API_KEY is set;
 * otherwise mail goes over SMTP via nodemailer, configured from
 * SettingsService (DB, encrypted) with env fallback. Resend wins because it
 * is the deliberate platform choice — SMTP stays so an operator can still
 * point the system at their own server from the Settings screen.
 *
 * `send()` is best-effort and never throws — email must never break the
 * action that triggered it (admin invite, password reset, failure alerts).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private cached: { signature: string; transporter: Transporter } | null = null;

  // Copy-alert throttle: last-sent time per dedupe key, to avoid inbox floods.
  private readonly alertThrottle = new Map<string, number>();
  private readonly ALERT_WINDOW_MS = 5 * 60 * 1000;

  constructor(
    private readonly settings: SettingsService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly resend: ResendService,
  ) {}

  isConfigured(): boolean {
    return this.resend.enabled || this.settings.hasSmtp();
  }

  /** Which transport a send would use right now. */
  activeTransport(): 'resend' | 'smtp' | 'none' {
    if (this.resend.enabled) return 'resend';
    return this.settings.hasSmtp() ? 'smtp' : 'none';
  }

  /**
   * Alert settings live on the SMTP row, but they are transport-independent —
   * fall back to the environment so alerts still work on a Resend-only setup.
   */
  private alertsEnabled(): boolean {
    const cfg = this.settings.getSmtpConfig();
    if (cfg) return cfg.alertsEnabled;
    return (this.config.get<string>('ALERTS_ENABLED') ?? 'true').toLowerCase() !== 'false';
  }

  private configuredAlertEmail(): string | null {
    const cfg = this.settings.getSmtpConfig();
    return cfg?.alertEmail || this.config.get<string>('ALERT_EMAIL')?.trim() || null;
  }

  private appUrl(): string | null {
    const u = this.config.get<string>('APP_URL');
    return u && u.trim().length > 0 ? u.replace(/\/+$/, '') : null;
  }

  private signature(cfg: SmtpConfig): string {
    return [cfg.host, cfg.port, cfg.secure, cfg.user, cfg.password].join('|');
  }

  private transportFor(cfg: SmtpConfig): Transporter {
    const sig = this.signature(cfg);
    if (this.cached && this.cached.signature === sig) return this.cached.transporter;
    const transporter = createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.password },
      connectionTimeout: 15_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    this.cached = { signature: sig, transporter };
    return transporter;
  }

  private fromAddress(cfg: SmtpConfig): string {
    const email = cfg.fromEmail || cfg.user;
    return cfg.fromName ? `"${cfg.fromName}" <${email}>` : email;
  }

  /** Verifies the active transport: the Resend key, or the SMTP connection. */
  async verify(cfg?: SmtpConfig | null): Promise<MailResult> {
    // An explicit config means the Settings screen is testing SMTP on purpose.
    if (!cfg && this.resend.enabled) return this.resend.verify();

    const c = cfg ?? this.settings.getSmtpConfig();
    if (!c) return { ok: false, message: 'No SMTP configuration set.' };
    try {
      await this.transportFor(c).verify();
      return { ok: true, message: `Connected to ${c.host}:${c.port} as ${c.user}.` };
    } catch (e) {
      return { ok: false, message: 'SMTP connection failed: ' + errMsg(e) };
    }
  }

  /** Sends using an explicit config — used by the Settings "test email" flow. */
  async sendWith(cfg: SmtpConfig, input: MailInput): Promise<MailResult> {
    try {
      const info = await this.transportFor(cfg).sendMail({
        from: this.fromAddress(cfg),
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });
      return { ok: true, message: `Email sent to ${input.to} (id ${info.messageId}).` };
    } catch (e) {
      return { ok: false, message: 'Send failed: ' + errMsg(e) };
    }
  }

  /** Best-effort send over the active transport. Never throws. */
  async send(input: MailInput): Promise<MailResult> {
    if (this.resend.enabled) {
      // `to` may be a comma-joined list (alerts); Resend wants an array.
      const to = input.to
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
      if (to.length === 0) return { ok: false, message: 'No recipient.' };

      const r = await this.resend.send({
        from: this.resend.defaultFrom,
        to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      if (!r.ok) this.logger.error(`Email "${input.subject}" to ${input.to} failed: ${r.message}`);
      return { ok: r.ok, message: r.message };
    }

    const cfg = this.settings.getSmtpConfig();
    if (!cfg) {
      this.logger.warn(`No mail transport configured — skipping "${input.subject}" to ${input.to}`);
      return { ok: false, message: 'No mail transport configured.' };
    }
    const r = await this.sendWith(cfg, input);
    if (!r.ok) this.logger.error(`Email "${input.subject}" to ${input.to} failed: ${r.message}`);
    return r;
  }

  // ---------------------------------------------------------------------------
  // Application emails (Phase 2 & 3). All best-effort — never throw.
  // ---------------------------------------------------------------------------

  /** New-admin invite with temporary credentials. */
  async sendAdminInvite(email: string, tempPassword: string): Promise<MailResult> {
    const { subject, html, text } = inviteEmail({ email, password: tempPassword, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Notice that a super-admin reset this admin's password. */
  async sendPasswordResetNotice(email: string, newPassword: string): Promise<MailResult> {
    const { subject, html, text } = resetEmail({ email, password: newPassword, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Self-service reset: a link to choose a new password. */
  async sendPasswordResetLink(email: string, token: string, expiresMinutes: number): Promise<MailResult> {
    const base = this.appUrl();
    const resetUrl = `${base ?? ''}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;
    const { subject, html, text } = passwordResetLinkEmail({
      email,
      url: base,
      resetUrl,
      expiresMinutes,
    });
    return this.send({ to: email, subject, html, text });
  }

  /** Sent after self-service sign-up. */
  async sendWelcome(email: string, name: string): Promise<MailResult> {
    const { subject, html, text } = welcomeEmail({ name, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Delivers a licence code to the customer who bought it. */
  async sendLicenseIssued(
    email: string,
    p: { productName: string; code: string; expiresAt?: Date | null },
  ): Promise<MailResult> {
    const { subject, html, text } = licenseIssuedEmail({
      productName: p.productName,
      code: p.code,
      expiresAt: p.expiresAt ? p.expiresAt.toISOString().slice(0, 10) : null,
      url: this.appUrl(),
    });
    return this.send({ to: email, subject, html, text });
  }

  /** Sends the VPS login once an admin has provisioned it. */
  async sendVpsProvisioned(
    email: string,
    p: {
      planName: string;
      host: string;
      port: number;
      username: string;
      password: string;
      notes: string | null;
      expiresAt: string | null;
    },
  ): Promise<MailResult> {
    const { subject, html, text } = vpsProvisionedEmail({ ...p, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Tells a customer their activated EA has stopped checking in. */
  async sendEaOffline(
    email: string,
    p: { productName: string; accountLogin: string; minutes: number },
  ): Promise<MailResult> {
    const { subject, html, text } = eaOfflineEmail({ ...p, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Tells a customer their EA is reporting again after an outage. */
  async sendEaRecovered(
    email: string,
    p: { productName: string; accountLogin: string },
  ): Promise<MailResult> {
    const { subject, html, text } = eaRecoveredEmail({ ...p, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Warns a customer that one of their EA strategies is losing over a window. */
  async sendStrategyDecay(
    email: string,
    p: {
      productName: string;
      accountLogin: string;
      strategy: string;
      windowDays: number;
      tradeCount: number;
      netProfit: string;
    },
  ): Promise<MailResult> {
    const { subject, html, text } = eaStrategyDecayEmail({ ...p, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Acknowledges a quotation request. Carries no price — there is none yet. */
  async sendQuoteReceived(
    email: string,
    p: { name: string; reference: string; subjectLine: string },
  ): Promise<MailResult> {
    const { subject, html, text } = quoteReceivedEmail({ ...p, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /** Sends the advisor's written reply to a quotation request. */
  async sendQuoteAnswered(
    email: string,
    p: { name: string; reference: string; subjectLine: string; note: string },
  ): Promise<MailResult> {
    const { subject, html, text } = quoteAnsweredEmail({ ...p, url: this.appUrl() });
    return this.send({ to: email, subject, html, text });
  }

  /**
   * Tells staff a lead just came in. Best-effort and never throws: a customer's
   * request must be recorded even when the mail transport is down, and they
   * have their own acknowledgement either way.
   */
  async sendNewQuoteAlert(p: {
    reference: string;
    subjectLine: string;
    name: string;
    email: string;
    phone: string | null;
    broker: string | null;
    accountSize: string | null;
    message: string;
    registered: boolean;
  }): Promise<void> {
    if (!this.isConfigured() || !this.alertsEnabled()) return;
    try {
      const recipients = await this.alertRecipients();
      if (recipients.length === 0) return;
      const { subject, html, text } = newQuoteAlertEmail({ ...p, url: this.appUrl() });
      await this.send({ to: recipients.join(','), subject, html, text });
    } catch (err) {
      this.logger.warn(`New-quote alert failed: ${(err as Error).message}`);
    }
  }

  /** Recipients for execution alerts: configured alertEmail, else all active super-admins. */
  private async alertRecipients(): Promise<string[]> {
    const configured = this.configuredAlertEmail();
    if (configured) return [configured];
    const admins = await this.prisma.user.findMany({
      where: { role: Role.SUPER_ADMIN, status: UserStatus.ACTIVE },
      select: { email: true },
    });
    return admins.map((a) => a.email);
  }

  /** One-time heads-up when a licensed EA opens its very first trade. */
  async sendEaFirstTrade(info: {
    account: string;
    product: string;
    customer?: string | null;
    symbol: string;
    side: string;
    lots: number;
    openPrice: number;
    openTime: string;
    strategy?: string | null;
  }): Promise<void> {
    const to = (await this.alertRecipients()).join(',');
    if (!to) return;
    const when = new Date(info.openTime).toLocaleString('en-GB', { timeZone: 'UTC' }) + ' UTC';
    const subject = `TradeFx: first trade opened on account ${info.account}`;
    const rows = [
      ['Account', info.account],
      ['Product', info.product],
      ['Customer', info.customer ?? '—'],
      ['Symbol', info.symbol],
      ['Direction', info.side],
      ['Lots', String(info.lots)],
      ['Open price', String(info.openPrice)],
      ['Strategy', info.strategy ? `Sanket-Strat-${info.strategy}` : '—'],
      ['Opened', when],
    ];
    const html =
      `<h2>Your EA just took its first trade</h2>` +
      `<table cellpadding="6" style="border-collapse:collapse">` +
      rows.map(([k, v]) => `<tr><td style="color:#667"><b>${k}</b></td><td>${v}</td></tr>`).join('') +
      `</table><p>Follow it live on the EA Monitor at <a href="https://tradefx.in/dashboard/ea">tradefx.in</a>.</p>`;
    const text = `Your EA opened its first trade.\n` + rows.map(([k, v]) => `${k}: ${v}`).join('\n') +
      `\n\nLive monitor: https://tradefx.in/dashboard/ea`;
    await this.send({ to, subject, html, text });
  }

  /**
   * Fire-and-forget alert on a failed execution. Skips when email/alerts are off, and
   * throttles per receiver+symbol so a broker outage can't flood the inbox.
   */
  async sendCopyAlert(evt: CopyAlertInput): Promise<void> {
    if (!this.isConfigured() || !this.alertsEnabled()) return;

    const key = `${evt.receiverAccountId}|${evt.symbol}|${evt.side}`;
    const now = Date.now();
    const last = this.alertThrottle.get(key) ?? 0;
    if (now - last < this.ALERT_WINDOW_MS) return;
    this.alertThrottle.set(key, now);

    try {
      const recipients = await this.alertRecipients();
      if (recipients.length === 0) return;

      const accounts = await this.prisma.account.findMany({
        where: { id: { in: [evt.sourceAccountId, evt.receiverAccountId] } },
        select: { id: true, label: true, login: true },
      });
      const label = (id: string) => {
        const a = accounts.find((x) => x.id === id);
        return a ? `${a.label} (#${a.login})` : id;
      };
      const source = label(evt.sourceAccountId);
      const receiver = label(evt.receiverAccountId);
      const order = `${evt.side} ${evt.lots} ${evt.symbol} (${evt.action})`;

      const { subject, html, text } = executionAlertEmail({
        order,
        master: source,
        slave: receiver,
        url: this.appUrl(),
      });
      await this.send({ to: recipients.join(', '), subject, html, text });
    } catch (e) {
      this.logger.error('Failed to send execution alert: ' + errMsg(e));
    }
  }
}
