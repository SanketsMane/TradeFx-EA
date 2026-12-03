import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Coupon, OrderStatus, PaymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PricingService } from '../pricing/pricing.service';
import { CouponsService } from '../coupons/coupons.service';
import { OxapayService } from '../oxapay/oxapay.service';
import { productName } from '../common/catalog';
import { generateLicenseCode } from '../common/license-code';
import { Actor } from '../common/scope';
import { CreateOrderDto, QuoteDto } from './dto/checkout.dto';

const money = (d: Prisma.Decimal | string | number): string => new Prisma.Decimal(d).toFixed(2);
const r2 = (d: Prisma.Decimal): Prisma.Decimal => d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
const REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Which gateway statuses mean "fully paid, fulfil the order". */
const PAID_STATUSES = new Set(['paid', 'complete', 'completed']);

export interface QuoteResult {
  productSlug: string;
  productName: string;
  currency: string;
  accounts: number;
  subtotal: string;
  discount: string;
  total: string;
  coupon: { code: string; applied: boolean } | null;
  lineItems: { label: string; quantity: number; unitAmount: string; amount: string }[];
}

interface ComputedQuote extends QuoteResult {
  couponRow: Coupon | null;
  totalDec: Prisma.Decimal;
  subtotalDec: Prisma.Decimal;
  discountDec: Prisma.Decimal;
}

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
    private readonly pricing: PricingService,
    private readonly coupons: CouponsService,
    private readonly oxapay: OxapayService,
  ) {}

  // ---------------------------------------------------------------------------
  // Pricing (server-side; a client-sent amount is never trusted)
  // ---------------------------------------------------------------------------
  private async compute(dto: QuoteDto): Promise<ComputedQuote> {
    const cfg = await this.pricing.priceConfig(dto.productSlug);
    const n = dto.accounts;
    const extraAccounts = n - 1;

    const normalBase = cfg.base;
    const subtotalDec = r2(normalBase.plus(cfg.extra.times(extraAccounts)));

    let effectiveBase = normalBase;
    let couponRow: Coupon | null = null;
    if (dto.couponCode && dto.couponCode.trim().length > 0) {
      couponRow = await this.coupons.validate(dto.couponCode, dto.productSlug);
      if (couponRow.currency.toUpperCase() !== cfg.currency.toUpperCase()) {
        throw new BadRequestException('That coupon is in a different currency to this product.');
      }
      const override = new Prisma.Decimal(couponRow.priceOverride);
      if (override.gte(normalBase)) {
        throw new BadRequestException('That coupon does not reduce the price of this product.');
      }
      effectiveBase = override;
    }

    const totalDec = r2(effectiveBase.plus(cfg.extra.times(extraAccounts)));
    const discountDec = r2(subtotalDec.minus(totalDec));

    const lineItems = [
      {
        label: `${productName(dto.productSlug)} — bot licence + set files (1 account)`,
        quantity: 1,
        unitAmount: money(effectiveBase),
        amount: money(effectiveBase),
      },
    ];
    if (extraAccounts > 0) {
      lineItems.push({
        label: 'Additional trading account (licence + set files)',
        quantity: extraAccounts,
        unitAmount: money(cfg.extra),
        amount: money(cfg.extra.times(extraAccounts)),
      });
    }

    return {
      productSlug: dto.productSlug,
      productName: productName(dto.productSlug),
      currency: cfg.currency,
      accounts: n,
      subtotal: money(subtotalDec),
      discount: money(discountDec),
      total: money(totalDec),
      coupon: couponRow ? { code: couponRow.code, applied: discountDec.gt(0) } : null,
      lineItems,
      couponRow,
      totalDec,
      subtotalDec,
      discountDec,
    };
  }

  async quote(dto: QuoteDto): Promise<QuoteResult> {
    const q = await this.compute(dto);
    // Strip the internal Decimal/row fields before returning to the client.
    const { couponRow: _c, totalDec: _t, subtotalDec: _s, discountDec: _d, ...view } = q;
    void _c; void _t; void _s; void _d;
    return view;
  }

  // ---------------------------------------------------------------------------
  // Order creation + gateway invoice
  // ---------------------------------------------------------------------------
  async createOrder(actor: Actor, dto: CreateOrderDto) {
    if (!this.oxapay.isReady()) {
      throw new BadRequestException('Online payment is not available right now. Please request a quote.');
    }

    // Idempotency: a repeat submit with the same key returns the first order.
    if (dto.idempotencyKey) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
        include: { payment: true },
      });
      if (existing) {
        if (existing.userId !== actor.sub) throw new BadRequestException('Invalid idempotency key.');
        return this.orderView(existing, existing.payment);
      }
    }

    const q = await this.compute(dto);

    const user = await this.prisma.user.findUnique({
      where: { id: actor.sub },
      select: { email: true },
    });

    // 1) Persist the order (PENDING) first so we have a reference to send the gateway.
    const order = await this.withUniqueRef((reference) =>
      this.prisma.order.create({
        data: {
          reference,
          userId: actor.sub,
          productSlug: q.productSlug,
          productName: q.productName,
          accounts: q.accounts,
          currency: q.currency,
          subtotal: q.subtotalDec,
          discount: q.discountDec,
          total: q.totalDec,
          couponId: q.couponRow?.id ?? null,
          couponCode: q.couponRow?.code ?? null,
          status: OrderStatus.PENDING,
          idempotencyKey: dto.idempotencyKey ?? null,
        },
      }),
    );

    // 2) Create the hosted invoice at the gateway (external call, outside any tx).
    let invoice;
    try {
      invoice = await this.oxapay.createInvoice({
        amount: money(q.totalDec),
        currency: q.currency,
        orderId: order.reference,
        email: user?.email ?? null,
      });
    } catch (err) {
      await this.prisma.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.FAILED },
      });
      throw err;
    }

    // 3) Record the payment and move the order to AWAITING_PAYMENT.
    const [, payment] = await this.prisma.$transaction([
      this.prisma.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.AWAITING_PAYMENT },
      }),
      this.prisma.payment.create({
        data: {
          orderId: order.id,
          provider: 'OXAPAY',
          trackId: invoice.trackId,
          paymentUrl: invoice.paymentUrl,
          amount: q.totalDec,
          currency: q.currency,
          status: PaymentStatus.WAITING,
          expiresAt: invoice.expiresAt,
        },
      }),
    ]);

    await this.audit.log({
      userId: actor.sub,
      action: 'ORDER_CREATED',
      entityType: 'Order',
      entityId: order.id,
      meta: {
        reference: order.reference,
        productSlug: q.productSlug,
        accounts: q.accounts,
        total: money(q.totalDec),
        currency: q.currency,
        coupon: q.couponRow?.code ?? null,
        trackId: invoice.trackId,
      },
    });

    return this.orderView({ ...order, status: OrderStatus.AWAITING_PAYMENT }, payment);
  }

  async listOrders(actor: Actor) {
    const rows = await this.prisma.order.findMany({
      where: { userId: actor.sub },
      orderBy: { createdAt: 'desc' },
      include: { payment: true },
    });
    return rows.map((o) => this.orderView(o, o.payment));
  }

  async getOrder(actor: Actor, id: string) {
    const o = await this.prisma.order.findFirst({
      where: { id, userId: actor.sub },
      include: { payment: true },
    });
    if (!o) throw new NotFoundException('Order not found');
    return this.orderView(o, o.payment);
  }

  // ---------------------------------------------------------------------------
  // Webhook (verified + deduped + re-inquired before fulfilment)
  // ---------------------------------------------------------------------------
  async handleWebhook(rawBody: string, hmacHeader: string | undefined) {
    if (!this.oxapay.verifyWebhook(rawBody, hmacHeader)) {
      throw new BadRequestException('Invalid signature');
    }

    let event: Record<string, unknown>;
    try {
      event = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      throw new BadRequestException('Invalid payload');
    }

    const trackId = event.track_id != null ? String(event.track_id) : null;
    const status = String(event.status ?? '').toLowerCase();
    const eventType = typeof event.type === 'string' ? event.type : null;
    if (!trackId) throw new BadRequestException('Missing track id');

    // Dedupe: the same (trackId, status) is processed exactly once.
    const dedupeKey = `OXAPAY:${trackId}:${status}`;
    try {
      await this.prisma.processedWebhook.create({
        data: { provider: 'OXAPAY', dedupeKey, trackId, eventType, status, payload: event as Prisma.InputJsonValue },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return { ok: true, duplicate: true };
      }
      throw err;
    }

    const payment = await this.prisma.payment.findUnique({
      where: { trackId },
      include: { order: true },
    });
    if (!payment) {
      // Unknown invoice — accept so the gateway stops retrying, but do nothing.
      this.logger.warn(`Webhook for unknown trackId ${trackId}`);
      return { ok: true, unknown: true };
    }

    // Re-verify against the gateway rather than trusting the callback body.
    const inquiry = await this.oxapay.getPayment(trackId);
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: this.mapStatus(inquiry.status),
        rawStatus: inquiry.status,
        paidAmount: inquiry.payAmount ? new Prisma.Decimal(inquiry.payAmount) : undefined,
        payCurrency: inquiry.payCurrency ?? undefined,
        txHash: inquiry.txHash ?? undefined,
      },
    });

    if (PAID_STATUSES.has(inquiry.status)) {
      await this.fulfill(payment.orderId);
    } else if (inquiry.status === 'expired') {
      await this.prisma.order.updateMany({
        where: { id: payment.orderId, status: { in: [OrderStatus.PENDING, OrderStatus.AWAITING_PAYMENT] } },
        data: { status: OrderStatus.EXPIRED },
      });
    }

    return { ok: true };
  }

  // ---------------------------------------------------------------------------
  // Fulfilment — idempotent: issue licences, redeem coupon, raise invoice
  // ---------------------------------------------------------------------------
  private async fulfill(orderId: string): Promise<void> {
    let emailPayload:
      | { userId: string; email: string; productName: string; codes: string[]; expiresAt: Date | null }
      | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        emailPayload = await this.prisma.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { id: orderId },
            include: { user: { select: { email: true } } },
          });
          if (!order) throw new NotFoundException('Order not found');
          // Idempotent: a repeat webhook never issues a second set of licences.
          if (order.status === OrderStatus.FULFILLED) return null;

          // Redeem the coupon atomically; if exhausted we still fulfil a paid order.
          if (order.couponId) {
            const claimed = await this.coupons.redeem(tx, order.couponId);
            if (!claimed) {
              this.logger.warn(`Coupon ${order.couponId} exhausted at fulfilment of ${order.reference}`);
            }
          }

          // Issue one licence per account, linked back to the order.
          const codes: string[] = [];
          for (let i = 0; i < order.accounts; i++) {
            codes.push(generateLicenseCode());
            await tx.botLicense.create({
              data: {
                code: codes[i],
                userId: order.userId,
                productSlug: order.productSlug,
                productName: order.productName,
                orderId: order.id,
              },
            });
          }

          // Sequential invoice number for the year.
          const year = new Date().getUTCFullYear();
          const prefix = `INV-${year}-`;
          const countThisYear = await tx.invoice.count({ where: { number: { startsWith: prefix } } });
          const number = `${prefix}${String(countThisYear + 1).padStart(4, '0')}`;
          await tx.invoice.create({
            data: {
              number,
              orderId: order.id,
              userId: order.userId,
              amount: order.total,
              currency: order.currency,
            },
          });

          await tx.order.update({
            where: { id: order.id },
            data: {
              status: OrderStatus.FULFILLED,
              paidAt: order.paidAt ?? new Date(),
              fulfilledAt: new Date(),
            },
          });

          return {
            userId: order.userId,
            email: order.user.email,
            productName: order.productName,
            codes,
            expiresAt: null,
          };
        });
        break; // success
      } catch (err) {
        // A code/number collision (P2002) is astronomically rare — retry the whole tx.
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          this.logger.warn(`Fulfilment collision for ${orderId}, retry ${attempt + 1}`);
          continue;
        }
        throw err;
      }
    }

    if (!emailPayload) return; // already fulfilled, or nothing to send

    await this.audit.log({
      action: 'ORDER_FULFILLED',
      entityType: 'Order',
      entityId: orderId,
      meta: { licences: emailPayload.codes.length },
    });

    // In-app notification for the customer (best-effort, never blocks fulfilment).
    const n = emailPayload.codes.length;
    await this.notifications.createForUsers([emailPayload.userId], {
      type: 'INFO',
      title: 'Payment received',
      body: `Your ${emailPayload.productName} licence${n > 1 ? `s (${n})` : ''} ${n > 1 ? 'are' : 'is'} ready — download and activate from My EA.`,
      meta: { kind: 'payment_received', orderId },
    });

    // Deliver each licence code (best-effort — email must never break fulfilment).
    for (const code of emailPayload.codes) {
      void this.mail.sendLicenseIssued(emailPayload.email, {
        productName: emailPayload.productName,
        code,
        expiresAt: emailPayload.expiresAt,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  private mapStatus(gateway: string): PaymentStatus {
    switch (gateway) {
      case 'paid':
      case 'complete':
      case 'completed':
        return PaymentStatus.PAID;
      case 'confirming':
        return PaymentStatus.CONFIRMING;
      case 'waiting':
      case 'new':
        return PaymentStatus.WAITING;
      case 'expired':
        return PaymentStatus.EXPIRED;
      case 'failed':
        return PaymentStatus.FAILED;
      case 'refunded':
        return PaymentStatus.REFUNDED;
      default:
        return PaymentStatus.WAITING;
    }
  }

  private orderView(
    o: {
      id: string;
      reference: string;
      productSlug: string;
      productName: string;
      accounts: number;
      currency: string;
      subtotal: Prisma.Decimal;
      discount: Prisma.Decimal;
      total: Prisma.Decimal;
      couponCode: string | null;
      status: OrderStatus;
      createdAt: Date;
      paidAt?: Date | null;
    },
    payment?: { paymentUrl: string | null; status: PaymentStatus; trackId: string | null } | null,
  ) {
    return {
      id: o.id,
      reference: o.reference,
      productSlug: o.productSlug,
      productName: o.productName,
      accounts: o.accounts,
      currency: o.currency,
      subtotal: money(o.subtotal),
      discount: money(o.discount),
      total: money(o.total),
      couponCode: o.couponCode,
      status: o.status,
      paymentUrl: payment?.paymentUrl ?? null,
      paymentStatus: payment?.status ?? null,
      createdAt: o.createdAt.toISOString(),
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    };
  }

  private async withUniqueRef<T>(create: (reference: string) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 6; attempt++) {
      let ref = 'TFX-ORD-';
      for (let i = 0; i < 6; i++) ref += REF_ALPHABET[Math.floor(Math.random() * REF_ALPHABET.length)];
      try {
        return await create(ref);
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') continue;
        throw err;
      }
    }
    throw new BadRequestException('Could not create an order reference. Please try again.');
  }
}
