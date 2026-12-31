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
import { isProductSlug, productName } from '../common/catalog';
import {
  VPS_CURRENCY,
  VPS_PLANS,
  VPS_SLA_MINUTES,
  vpsPrice,
  vpsProductName,
  vpsProductSlug,
  type BillingCycle,
  type VpsPlanCode,
} from '../common/vps-plans';
import { generateLicenseCode } from '../common/license-code';
import { Actor } from '../common/scope';
import {
  AddonQuoteDto,
  CreateAddonOrderDto,
  CreateOrderDto,
  CreateVpsOrderDto,
  QuoteDto,
} from './dto/checkout.dto';

const money = (d: Prisma.Decimal | string | number): string => new Prisma.Decimal(d).toFixed(2);
const r2 = (d: Prisma.Decimal): Prisma.Decimal => d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
const REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * Discount applied to an additional-account purchase for a product the customer
 * already owns: 50% off the product's base price, per account. Expressed as the
 * fraction of the list price that is actually charged (0.50 = half price).
 */
const ADDON_CHARGE_RATE = new Prisma.Decimal('0.5');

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

    // List (anchor) price for the first account — before any discount.
    const normalBase = cfg.base;
    const subtotalDec = r2(normalBase.plus(cfg.extra.times(extraAccounts)));

    // Automatic promo price (applies to everyone, no code). This is the base a
    // buyer pays unless a coupon beats it further.
    let effectiveBase = cfg.sale && cfg.sale.lt(normalBase) ? cfg.sale : normalBase;
    let couponRow: Coupon | null = null;
    if (dto.couponCode && dto.couponCode.trim().length > 0) {
      couponRow = await this.coupons.validate(dto.couponCode, dto.productSlug);
      if (couponRow.currency.toUpperCase() !== cfg.currency.toUpperCase()) {
        throw new BadRequestException('That coupon is in a different currency to this product.');
      }
      const override = new Prisma.Decimal(couponRow.priceOverride);
      // The coupon must beat the price the buyer would already get (incl. the sale).
      if (override.gte(effectiveBase)) {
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
  // Additional-account (add-on) pricing — 50% off the base price, per account.
  // No coupon stacking; the discount is the add-on rate and nothing else.
  // ---------------------------------------------------------------------------
  private async computeAddon(dto: AddonQuoteDto): Promise<ComputedQuote> {
    if (!isProductSlug(dto.productSlug)) {
      throw new BadRequestException('Unknown product.');
    }
    const cfg = await this.pricing.priceConfig(dto.productSlug);
    const n = dto.accounts;
    const name = productName(dto.productSlug);

    const unit = r2(cfg.base.times(ADDON_CHARGE_RATE)); // half price, rounded once
    const subtotalDec = r2(cfg.base.times(n)); // what the accounts would cost at list
    const totalDec = r2(unit.times(n));
    const discountDec = r2(subtotalDec.minus(totalDec));

    return {
      productSlug: dto.productSlug,
      productName: name,
      currency: cfg.currency,
      accounts: n,
      subtotal: money(subtotalDec),
      discount: money(discountDec),
      total: money(totalDec),
      coupon: null,
      lineItems: [
        {
          label: `${name} — additional account licence (50% off)`,
          quantity: n,
          unitAmount: money(unit),
          amount: money(totalDec),
        },
      ],
      couponRow: null,
      totalDec,
      subtotalDec,
      discountDec,
    };
  }

  async addonQuote(dto: AddonQuoteDto): Promise<QuoteResult> {
    const q = await this.computeAddon(dto);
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

  /**
   * Create an additional-account order (half price) for a product the customer
   * already owns, and a hosted crypto invoice for it. On payment, the standard
   * fulfilment issues one extra licence per account, which the customer then
   * activates from the Activation page.
   */
  async createAddonOrder(actor: Actor, dto: CreateAddonOrderDto) {
    if (!this.oxapay.isReady()) {
      throw new BadRequestException('Online payment is not available right now. Please request a quote.');
    }

    // Eligibility: the add-on price is only for someone who already bought the EA.
    const owned = await this.prisma.botLicense.count({
      where: { userId: actor.sub, productSlug: dto.productSlug },
    });
    if (owned === 0) {
      throw new BadRequestException(
        `Buy ${productName(dto.productSlug)} from the Store first — the 50% off price is for additional accounts only.`,
      );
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

    const q = await this.computeAddon(dto);

    const user = await this.prisma.user.findUnique({
      where: { id: actor.sub },
      select: { email: true },
    });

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
          status: OrderStatus.PENDING,
          idempotencyKey: dto.idempotencyKey ?? null,
        },
      }),
    );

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
      action: 'ADDON_ORDER_CREATED',
      entityType: 'Order',
      entityId: order.id,
      meta: {
        reference: order.reference,
        productSlug: q.productSlug,
        accounts: q.accounts,
        total: money(q.totalDec),
        discount: money(q.discountDec),
        currency: q.currency,
        trackId: invoice.trackId,
      },
    });

    return this.orderView({ ...order, status: OrderStatus.AWAITING_PAYMENT }, payment);
  }

  /**
   * Create a Forex VPS order (price computed server-side from the plan catalogue)
   * and a hosted crypto invoice. On payment, fulfilment creates a VPS
   * provisioning record for an admin to deliver the credentials within 1 hour.
   */
  async createVpsOrder(actor: Actor, dto: CreateVpsOrderDto) {
    if (!this.oxapay.isReady()) {
      throw new BadRequestException('Online payment is not available right now. Please contact support.');
    }

    const plan = dto.plan as VpsPlanCode;
    const cycle = dto.cycle as BillingCycle;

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

    const totalDec = r2(new Prisma.Decimal(vpsPrice(plan, cycle)));
    const slug = vpsProductSlug(plan);
    const name = vpsProductName(plan, cycle);

    const user = await this.prisma.user.findUnique({
      where: { id: actor.sub },
      select: { email: true },
    });

    const order = await this.withUniqueRef((reference) =>
      this.prisma.order.create({
        data: {
          reference,
          userId: actor.sub,
          kind: 'VPS',
          productSlug: slug,
          productName: name,
          accounts: 1,
          billingCycle: cycle,
          currency: VPS_CURRENCY,
          subtotal: totalDec,
          discount: new Prisma.Decimal(0),
          total: totalDec,
          status: OrderStatus.PENDING,
          idempotencyKey: dto.idempotencyKey ?? null,
        },
      }),
    );

    let invoice;
    try {
      invoice = await this.oxapay.createInvoice({
        amount: money(totalDec),
        currency: VPS_CURRENCY,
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
          amount: totalDec,
          currency: VPS_CURRENCY,
          status: PaymentStatus.WAITING,
          expiresAt: invoice.expiresAt,
        },
      }),
    ]);

    await this.audit.log({
      userId: actor.sub,
      action: 'VPS_ORDER_CREATED',
      entityType: 'Order',
      entityId: order.id,
      meta: {
        reference: order.reference,
        plan,
        cycle,
        total: money(totalDec),
        currency: VPS_CURRENCY,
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

    // Lazy expiry: if the gateway invoice lifetime has elapsed on a still-unpaid
    // order (and no "expired" webhook arrived), reflect it as EXPIRED so the
    // customer's checkout stops waiting. A late "paid" webhook still fulfils it.
    const unpaid = o.status === OrderStatus.PENDING || o.status === OrderStatus.AWAITING_PAYMENT;
    if (unpaid && o.payment?.expiresAt && o.payment.expiresAt.getTime() < Date.now()) {
      await this.prisma.order.updateMany({
        where: { id: o.id, status: { in: [OrderStatus.PENDING, OrderStatus.AWAITING_PAYMENT] } },
        data: { status: OrderStatus.EXPIRED },
      });
      return this.orderView({ ...o, status: OrderStatus.EXPIRED }, o.payment);
    }
    return this.orderView(o, o.payment);
  }

  // ---------------------------------------------------------------------------
  // Admin: every order across all customers
  // ---------------------------------------------------------------------------
  /** Admin listing of all orders (newest first), optionally filtered by status. */
  async listAllOrders(opts: { status?: OrderStatus } = {}) {
    const rows = await this.prisma.order.findMany({
      where: opts.status ? { status: opts.status } : {},
      orderBy: { createdAt: 'desc' },
      take: 500,
      include: {
        payment: { select: { status: true, trackId: true } },
        user: { select: { email: true, fullName: true } },
        _count: { select: { licenses: true } },
        vpsService: { select: { status: true } },
      },
    });
    return rows.map((o) => ({
      id: o.id,
      reference: o.reference,
      kind: o.kind,
      productName: o.productName,
      productSlug: o.productSlug,
      accounts: o.accounts,
      billingCycle: o.billingCycle,
      currency: o.currency,
      subtotal: money(o.subtotal),
      discount: money(o.discount),
      total: money(o.total),
      couponCode: o.couponCode,
      status: o.status,
      paymentStatus: o.payment?.status ?? null,
      buyerEmail: o.user?.email ?? null,
      buyerName: o.user?.fullName ?? null,
      licenseCount: o._count.licenses,
      vpsStatus: o.vpsService?.status ?? null,
      createdAt: o.createdAt.toISOString(),
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    }));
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
  // Fulfilment — idempotent. BOT orders issue licences; VPS orders create a
  // provisioning record for an admin to fulfil. Both raise an invoice.
  // ---------------------------------------------------------------------------
  private async fulfill(orderId: string): Promise<void> {
    type Payload =
      | {
          kind: 'bot';
          userId: string;
          email: string;
          productName: string;
          codes: string[];
          expiresAt: Date | null;
        }
      | {
          kind: 'vps';
          userId: string;
          email: string;
          planName: string;
          cycle: string;
          dueBy: Date;
        }
      | null;
    let payload: Payload = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        payload = await this.prisma.$transaction(async (tx): Promise<Payload> => {
          const order = await tx.order.findUnique({
            where: { id: orderId },
            include: { user: { select: { email: true } } },
          });
          if (!order) throw new NotFoundException('Order not found');
          // Idempotent: a repeat webhook never fulfils twice.
          if (order.status === OrderStatus.FULFILLED) return null;

          const paidAt = order.paidAt ?? new Date();

          // Sequential invoice number for the year — shared by both kinds.
          const year = new Date().getUTCFullYear();
          const prefix = `INV-${year}-`;
          const countThisYear = await tx.invoice.count({ where: { number: { startsWith: prefix } } });
          const number = `${prefix}${String(countThisYear + 1).padStart(4, '0')}`;
          const raiseInvoice = () =>
            tx.invoice.create({
              data: {
                number,
                orderId: order.id,
                userId: order.userId,
                amount: order.total,
                currency: order.currency,
              },
            });
          const markFulfilled = () =>
            tx.order.update({
              where: { id: order.id },
              data: { status: OrderStatus.FULFILLED, paidAt, fulfilledAt: new Date() },
            });

          // ---- VPS: create the provisioning record (admin delivers creds) ----
          if (order.kind === 'VPS') {
            const planCode = order.productSlug.replace(/^vps-/, '').toUpperCase() as VpsPlanCode;
            const def = VPS_PLANS[planCode];
            const cycle = (order.billingCycle as BillingCycle) ?? 'monthly';
            const dueBy = new Date(paidAt.getTime() + VPS_SLA_MINUTES * 60_000);
            const expiresAt = new Date(paidAt.getTime());
            if (cycle === 'annual') expiresAt.setUTCFullYear(expiresAt.getUTCFullYear() + 1);
            else expiresAt.setUTCMonth(expiresAt.getUTCMonth() + 1);

            await tx.vpsService.create({
              data: {
                orderId: order.id,
                userId: order.userId,
                plan: planCode,
                planName: def?.name ?? order.productName,
                cycle,
                dueBy,
                expiresAt,
              },
            });
            await raiseInvoice();
            await markFulfilled();
            return {
              kind: 'vps',
              userId: order.userId,
              email: order.user.email,
              planName: def?.name ?? order.productName,
              cycle,
              dueBy,
            };
          }

          // ---- BOT: redeem coupon + issue one licence per account ----
          if (order.couponId) {
            const claimed = await this.coupons.redeem(tx, order.couponId);
            if (!claimed) {
              this.logger.warn(`Coupon ${order.couponId} exhausted at fulfilment of ${order.reference}`);
            }
          }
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
          await raiseInvoice();
          await markFulfilled();
          return {
            kind: 'bot',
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

    if (!payload) return; // already fulfilled, or nothing to do

    if (payload.kind === 'vps') {
      await this.audit.log({
        action: 'ORDER_FULFILLED',
        entityType: 'Order',
        entityId: orderId,
        meta: { kind: 'VPS', plan: payload.planName },
      });
      // Customer: it's being set up within the hour.
      await this.notifications.createForUsers([payload.userId], {
        type: 'INFO',
        title: 'VPS payment received',
        body: `Your ${payload.planName} VPS is being set up. You'll get the login details within 1 hour.`,
        meta: { kind: 'vps_pending', orderId },
      });
      // Staff: a VPS waiting to be provisioned.
      await this.notifications.notifyAdmins({
        type: 'INFO',
        title: 'New VPS order to provision',
        body: `${payload.planName} (${payload.cycle}) for ${payload.email}. Deliver the login by the 1-hour deadline.`,
        meta: { kind: 'vps_provision', orderId },
      });
      return;
    }

    // ---- BOT ----
    await this.audit.log({
      action: 'ORDER_FULFILLED',
      entityType: 'Order',
      entityId: orderId,
      meta: { licences: payload.codes.length },
    });
    const n = payload.codes.length;
    await this.notifications.createForUsers([payload.userId], {
      type: 'INFO',
      title: 'Payment received',
      body: `Your ${payload.productName} licence${n > 1 ? `s (${n})` : ''} ${n > 1 ? 'are' : 'is'} ready — download and activate from My EA.`,
      meta: { kind: 'payment_received', orderId },
    });
    for (const code of payload.codes) {
      void this.mail.sendLicenseIssued(payload.email, {
        productName: payload.productName,
        code,
        expiresAt: payload.expiresAt,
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
