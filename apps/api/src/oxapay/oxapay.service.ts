import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { SettingsService } from '../settings/settings.service';

/**
 * Oxapay crypto-payment gateway client (hosted-invoice flow).
 *
 * Verified against the official OxaPay v1 SDK:
 *   - Base URL      https://api.oxapay.com/v1
 *   - Create invoice POST /payment/invoice, header `merchant_api_key`
 *   - Inquiry       GET  /payment/{track_id}, header `merchant_api_key`
 *   - Webhook       HMAC-SHA512 hex of the RAW body, keyed by the merchant key,
 *                   delivered in the `HMAC` header; constant-time compared.
 *
 * All config (keys, options) comes from SettingsService so an admin tunes it in
 * the dashboard; keys live encrypted at rest and never appear in logs.
 */
const BASE_URL = 'https://api.oxapay.com/v1';
const REQUEST_TIMEOUT_MS = 20_000;

export interface CreateInvoiceInput {
  amount: string; // decimal string, order currency
  currency: string; // e.g. "USD"
  orderId: string; // our order reference → Oxapay order_id
  email?: string | null;
  /** Overrides the admin default description/return/callback when provided. */
  description?: string;
  returnUrl?: string;
  callbackUrl?: string;
}

export interface OxapayInvoice {
  trackId: string;
  paymentUrl: string;
  expiresAt: Date | null;
  raw: Record<string, unknown>;
}

export interface OxapayPayment {
  trackId: string;
  status: string; // gateway status string, lowercased
  amount: string | null;
  currency: string | null;
  payAmount: string | null;
  payCurrency: string | null;
  txHash: string | null;
  orderId: string | null;
  raw: Record<string, unknown>;
}

interface Envelope {
  data?: Record<string, unknown>;
  status?: number | string;
  message?: string;
  error?: unknown;
}

@Injectable()
export class OxapayService {
  private readonly logger = new Logger(OxapayService.name);

  constructor(private readonly settings: SettingsService) {}

  /** True when an admin has enabled payments and stored a merchant key. */
  isReady(): boolean {
    return this.settings.isOxapayReady();
  }

  private merchantKey(): string {
    const cfg = this.settings.getOxapayConfig();
    if (!cfg?.enabled || !cfg.merchantKey) {
      throw new ServiceUnavailableException('Online payment is not available right now.');
    }
    return cfg.merchantKey;
  }

  private async call(
    method: 'GET' | 'POST',
    path: string,
    body?: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`${BASE_URL}/${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          merchant_api_key: this.merchantKey(),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      // A timeout or network failure leaves the outcome UNKNOWN — never assume success.
      this.logger.error(`Oxapay ${method} ${path} failed: ${(err as Error).message}`);
      throw new ServiceUnavailableException('Payment gateway is unreachable. Please try again.');
    } finally {
      clearTimeout(timer);
    }

    let json: Envelope;
    try {
      json = (await res.json()) as Envelope;
    } catch {
      throw new ServiceUnavailableException('Payment gateway returned an unreadable response.');
    }

    // Oxapay's success envelope carries `error: {}` (an EMPTY object, which is
    // truthy) and `status: 200`. Only a non-empty error — or a non-OK HTTP /
    // business status — is a real failure.
    const err = json.error;
    const hasError =
      (typeof err === 'string' && err.trim() !== '') ||
      (err != null && typeof err === 'object' && Object.keys(err as object).length > 0);
    const statusOk =
      json.status == null ||
      json.status === 200 ||
      json.status === '200' ||
      String(json.status).toLowerCase() === 'success';

    if (!res.ok || hasError || !statusOk) {
      const msg =
        (typeof err === 'string' && err) ||
        (err && typeof err === 'object' && Object.keys(err as object).length
          ? JSON.stringify(err)
          : '') ||
        json.message ||
        `HTTP ${res.status}`;
      this.logger.warn(`Oxapay ${method} ${path} rejected: ${msg}`);
      throw new BadRequestException(`Payment gateway error: ${msg}`);
    }
    return json.data ?? {};
  }

  /** Create a hosted invoice; returns the track id + hosted payment URL. */
  async createInvoice(input: CreateInvoiceInput): Promise<OxapayInvoice> {
    const cfg = this.settings.getOxapayConfig();
    if (!cfg) throw new ServiceUnavailableException('Online payment is not available right now.');

    const payload: Record<string, unknown> = {
      amount: Number(input.amount),
      currency: input.currency,
      order_id: input.orderId,
      // mixed_payment lets the payer top up if the price moves mid-payment.
      mixed_payment: true,
      fee_paid_by_payer: cfg.feePaidByPayer ? 1 : 0,
      sandbox: cfg.sandbox,
    };
    if (cfg.lifetimeMinutes) payload.lifetime = cfg.lifetimeMinutes;
    if (cfg.underpaidCoverage) payload.under_paid_coverage = Number(cfg.underpaidCoverage);
    const callbackUrl = input.callbackUrl ?? cfg.callbackUrl;
    if (callbackUrl) payload.callback_url = callbackUrl;
    const returnUrl = input.returnUrl ?? cfg.returnUrl;
    if (returnUrl) payload.return_url = returnUrl;
    const description = input.description ?? cfg.description;
    if (description) payload.description = description;
    if (cfg.thanksMessage) payload.thanks_message = cfg.thanksMessage;
    if (input.email) payload.email = input.email;

    const data = await this.call('POST', 'payment/invoice', payload);
    const trackId = data.track_id != null ? String(data.track_id) : '';
    const paymentUrl = typeof data.payment_url === 'string' ? data.payment_url : '';
    if (!trackId || !paymentUrl) {
      throw new ServiceUnavailableException('Payment gateway did not return a payment link.');
    }
    return {
      trackId,
      paymentUrl,
      expiresAt: this.parseExpiry(data.expired_at),
      raw: data,
    };
  }

  /** Re-read a payment's state from the gateway (source of truth at fulfilment). */
  async getPayment(trackId: string): Promise<OxapayPayment> {
    const data = await this.call('GET', `payment/${encodeURIComponent(trackId)}`);
    return {
      trackId: data.track_id != null ? String(data.track_id) : trackId,
      status: String(data.status ?? '').toLowerCase(),
      amount: data.amount != null ? String(data.amount) : null,
      currency: typeof data.currency === 'string' ? data.currency : null,
      payAmount: data.pay_amount != null ? String(data.pay_amount) : null,
      payCurrency: typeof data.pay_currency === 'string' ? data.pay_currency : null,
      txHash: typeof data.tx_hash === 'string' ? data.tx_hash : null,
      orderId: typeof data.order_id === 'string' ? data.order_id : null,
      raw: data,
    };
  }

  /**
   * Verify an inbound webhook: HMAC-SHA512 hex of the exact raw body, keyed by
   * the merchant API key, constant-time compared to the `HMAC` header. Returns
   * true only on a byte-exact match.
   */
  verifyWebhook(rawBody: string, hmacHeader: string | undefined): boolean {
    if (!hmacHeader) return false;
    const cfg = this.settings.getOxapayConfig();
    if (!cfg?.merchantKey) return false;
    const expected = createHmac('sha512', cfg.merchantKey).update(rawBody, 'utf8').digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(hmacHeader, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  private parseExpiry(value: unknown): Date | null {
    if (value == null) return null;
    // Oxapay may send a unix seconds number or an ISO string.
    if (typeof value === 'number') return new Date(value * 1000);
    const asNum = Number(value);
    if (Number.isFinite(asNum) && String(value).trim() !== '') return new Date(asNum * 1000);
    const d = new Date(String(value));
    return Number.isNaN(d.getTime()) ? null : d;
  }
}
