import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Coupon, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { isProductSlug } from '../common/catalog';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';

/** Trim + uppercase, so "tfx-50 " and "TFX-50" are the same code. */
export function normalizeCouponCode(input: string): string {
  return input.trim().toUpperCase();
}

export interface CouponView {
  id: string;
  code: string;
  productSlug: string | null;
  priceOverride: string; // 2dp
  currency: string;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  note: string | null;
  createdAt: string;
}

function money(d: Prisma.Decimal | string): string {
  return new Prisma.Decimal(d).toFixed(2);
}

function toView(c: Coupon): CouponView {
  return {
    id: c.id,
    code: c.code,
    productSlug: c.productSlug,
    priceOverride: money(c.priceOverride),
    currency: c.currency,
    expiresAt: c.expiresAt?.toISOString() ?? null,
    maxUses: c.maxUses,
    usedCount: c.usedCount,
    active: c.active,
    note: c.note,
    createdAt: c.createdAt.toISOString(),
  };
}

@Injectable()
export class CouponsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // -------- admin --------

  async list(): Promise<CouponView[]> {
    const rows = await this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(toView);
  }

  async create(dto: CreateCouponDto, actorId: string): Promise<CouponView> {
    const code = normalizeCouponCode(dto.code);
    if (dto.productSlug && !isProductSlug(dto.productSlug)) {
      throw new BadRequestException('Unknown product for this coupon');
    }
    const exists = await this.prisma.coupon.findUnique({ where: { code } });
    if (exists) throw new BadRequestException('A coupon with this code already exists');

    const row = await this.prisma.coupon.create({
      data: {
        code,
        productSlug: dto.productSlug ?? null,
        priceOverride: new Prisma.Decimal(dto.priceOverride).toDecimalPlaces(2),
        currency: (dto.currency ?? 'USD').toUpperCase(),
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        maxUses: dto.maxUses ?? null,
        active: dto.active ?? true,
        note: dto.note ?? null,
        createdById: actorId,
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'COUPON_CREATED',
      entityType: 'Coupon',
      entityId: row.id,
      meta: { code, priceOverride: money(row.priceOverride), currency: row.currency },
    });

    return toView(row);
  }

  async update(id: string, dto: UpdateCouponDto, actorId: string): Promise<CouponView> {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Coupon not found');
    if (dto.productSlug && !isProductSlug(dto.productSlug)) {
      throw new BadRequestException('Unknown product for this coupon');
    }

    const row = await this.prisma.coupon.update({
      where: { id },
      data: {
        ...(dto.productSlug !== undefined ? { productSlug: dto.productSlug } : {}),
        ...(dto.priceOverride !== undefined
          ? { priceOverride: new Prisma.Decimal(dto.priceOverride).toDecimalPlaces(2) }
          : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency.toUpperCase() } : {}),
        ...(dto.expiresAt !== undefined
          ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
          : {}),
        ...(dto.maxUses !== undefined ? { maxUses: dto.maxUses } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        ...(dto.note !== undefined ? { note: dto.note } : {}),
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'COUPON_UPDATED',
      entityType: 'Coupon',
      entityId: id,
      meta: { code: row.code },
    });

    return toView(row);
  }

  async remove(id: string, actorId: string): Promise<void> {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Coupon not found');
    await this.prisma.coupon.delete({ where: { id } });
    await this.audit.log({
      userId: actorId,
      action: 'COUPON_DELETED',
      entityType: 'Coupon',
      entityId: id,
      meta: { code: existing.code },
    });
  }

  // -------- checkout --------

  /**
   * Resolve a code to a coupon valid for `productSlug` right now, or throw a
   * clear BadRequest. Does NOT redeem it — redemption happens atomically at
   * fulfilment (see `redeem`).
   */
  async validate(code: string, productSlug: string): Promise<Coupon> {
    const normalized = normalizeCouponCode(code);
    const coupon = await this.prisma.coupon.findUnique({ where: { code: normalized } });
    if (!coupon || !coupon.active) {
      throw new BadRequestException('That coupon code is not valid.');
    }
    if (coupon.expiresAt && coupon.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('That coupon has expired.');
    }
    if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) {
      throw new BadRequestException('That coupon has already been fully used.');
    }
    if (coupon.productSlug && coupon.productSlug !== productSlug) {
      throw new BadRequestException('That coupon does not apply to this product.');
    }
    return coupon;
  }

  /**
   * Atomically record one redemption. Returns true if a use was claimed; false
   * if the coupon was concurrently exhausted. Call inside the fulfilment
   * transaction, passing its tx client, so a race can never over-redeem.
   */
  async redeem(tx: Prisma.TransactionClient, couponId: string): Promise<boolean> {
    const res = await tx.coupon.updateMany({
      where: {
        id: couponId,
        active: true,
        OR: [{ maxUses: null }, { usedCount: { lt: tx.coupon.fields.maxUses } }],
      },
      data: { usedCount: { increment: 1 } },
    });
    return res.count === 1;
  }
}
