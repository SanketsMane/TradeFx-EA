import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { Prisma, ProductPrice } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../common/audit/audit.service';
import { PRODUCT_SLUGS, isProductSlug, productName } from '../common/catalog';
import { SetPriceDto } from './dto/set-price.dto';

/** Starting prices seeded once for every product; admins edit from there. */
const DEFAULT_BASE = '1600.00';
const DEFAULT_EXTRA = '800.00';
const DEFAULT_CURRENCY = 'USD';

/** Guard-rail so a fat-fingered "accounts=100000" can't build an absurd order. */
export const MAX_ACCOUNTS = 50;

export interface PriceView {
  productSlug: string;
  productName: string;
  basePrice: string; // decimal string, 2dp — list/anchor price for the first account
  salePrice: string | null; // decimal string, 2dp — promo price everyone pays, or null
  extraAccountPrice: string; // decimal string, 2dp
  currency: string;
  active: boolean;
  updatedAt: Date;
}

export interface PriceQuote {
  productSlug: string;
  productName: string;
  currency: string;
  accounts: number;
  extraAccounts: number;
  unitBase: string;
  unitExtra: string;
  subtotal: string;
  total: string;
  lineItems: { label: string; quantity: number; unitAmount: string; amount: string }[];
}

function money(d: Prisma.Decimal | string): string {
  return new Prisma.Decimal(d).toFixed(2);
}

/** The sale price, only when it is set AND genuinely below the list price. */
function effectiveSale(row: ProductPrice): Prisma.Decimal | null {
  if (row.salePrice === null || row.salePrice === undefined) return null;
  const sale = new Prisma.Decimal(row.salePrice);
  return sale.gt(0) && sale.lt(new Prisma.Decimal(row.basePrice)) ? sale : null;
}

function toView(row: ProductPrice): PriceView {
  const sale = effectiveSale(row);
  return {
    productSlug: row.productSlug,
    productName: productName(row.productSlug),
    basePrice: money(row.basePrice),
    salePrice: sale ? money(sale) : null,
    extraAccountPrice: money(row.extraAccountPrice),
    currency: row.currency,
    active: row.active,
    updatedAt: row.updatedAt,
  };
}

@Injectable()
export class PricingService implements OnModuleInit {
  private readonly logger = new Logger(PricingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Idempotently seed a default price row for every catalogue product. */
  async onModuleInit(): Promise<void> {
    try {
      const res = await this.prisma.productPrice.createMany({
        data: PRODUCT_SLUGS.map((slug) => ({
          productSlug: slug,
          basePrice: new Prisma.Decimal(DEFAULT_BASE),
          extraAccountPrice: new Prisma.Decimal(DEFAULT_EXTRA),
          currency: DEFAULT_CURRENCY,
          active: true,
        })),
        skipDuplicates: true,
      });
      if (res.count > 0) this.logger.log(`Seeded ${res.count} default product price(s)`);
    } catch (err) {
      // Never block boot on seeding (e.g. first-run before migration in some envs).
      this.logger.warn(`Price seeding skipped: ${(err as Error).message}`);
    }
  }

  /** @param onlyActive true for public display, false for the admin editor. */
  async list(onlyActive: boolean): Promise<PriceView[]> {
    const rows = await this.prisma.productPrice.findMany({
      orderBy: { productSlug: 'asc' },
      ...(onlyActive ? { where: { active: true } } : {}),
    });
    return rows.map(toView);
  }

  async get(slug: string): Promise<PriceView> {
    const row = await this.prisma.productPrice.findUnique({ where: { productSlug: slug } });
    if (!row) throw new NotFoundException('No price configured for this product');
    return toView(row);
  }

  /**
   * Price a purchase of `accounts` trading accounts for a product.
   * total = basePrice + (accounts - 1) * extraAccountPrice.
   * Exact Decimal arithmetic; result normalised to 2dp once.
   */
  async quote(slug: string, accounts: number): Promise<PriceQuote> {
    if (!isProductSlug(slug)) throw new BadRequestException('Unknown product');
    const n = Number(accounts);
    if (!Number.isInteger(n) || n < 1 || n > MAX_ACCOUNTS) {
      throw new BadRequestException(`accounts must be a whole number between 1 and ${MAX_ACCOUNTS}`);
    }

    const row = await this.prisma.productPrice.findUnique({ where: { productSlug: slug } });
    if (!row || !row.active) {
      throw new BadRequestException('This product is not available for online purchase.');
    }

    const base = new Prisma.Decimal(row.basePrice);
    const sale = effectiveSale(row);
    const effBase = sale ?? base; // what the first account actually costs
    const extra = new Prisma.Decimal(row.extraAccountPrice);
    const extraAccounts = n - 1;
    const extraTotal = extra.times(extraAccounts);
    const r2 = (d: Prisma.Decimal) => d.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
    const listTotal = r2(base.plus(extraTotal)); // before the automatic sale
    const total = r2(effBase.plus(extraTotal)); // charged

    const lineItems = [
      {
        label: `${productName(slug)} — bot licence + set files (1 account)`,
        quantity: 1,
        unitAmount: money(effBase),
        amount: money(effBase),
      },
    ];
    if (extraAccounts > 0) {
      lineItems.push({
        label: 'Additional trading account (licence + set files)',
        quantity: extraAccounts,
        unitAmount: money(extra),
        amount: money(extraTotal),
      });
    }

    return {
      productSlug: slug,
      productName: productName(slug),
      currency: row.currency,
      accounts: n,
      extraAccounts,
      unitBase: money(effBase),
      unitExtra: money(extra),
      subtotal: money(listTotal),
      total: money(total),
      lineItems,
    };
  }

  /**
   * Raw price config for a purchasable product, as exact Decimals. Throws if the
   * product is unknown or not available for online purchase. Used by checkout to
   * compute order totals server-side (never trusting a client-sent amount).
   */
  async priceConfig(slug: string): Promise<{
    base: Prisma.Decimal;
    sale: Prisma.Decimal | null;
    extra: Prisma.Decimal;
    currency: string;
  }> {
    if (!isProductSlug(slug)) throw new BadRequestException('Unknown product');
    const row = await this.prisma.productPrice.findUnique({ where: { productSlug: slug } });
    if (!row || !row.active) {
      throw new BadRequestException('This product is not available for online purchase.');
    }
    return {
      base: new Prisma.Decimal(row.basePrice),
      sale: effectiveSale(row),
      extra: new Prisma.Decimal(row.extraAccountPrice),
      currency: row.currency,
    };
  }

  /** Admin upsert of a product's price. */
  async set(slug: string, dto: SetPriceDto, actorId: string): Promise<PriceView> {
    if (!isProductSlug(slug)) throw new BadRequestException('Unknown product');

    const basePrice = new Prisma.Decimal(dto.basePrice).toDecimalPlaces(2);
    const extraAccountPrice = new Prisma.Decimal(dto.extraAccountPrice).toDecimalPlaces(2);
    const currency = (dto.currency ?? DEFAULT_CURRENCY).toUpperCase();

    // Optional promo price. Omitted => left unchanged; '' (empty) => clear the
    // sale; otherwise it must be a positive amount strictly below basePrice.
    let saleField: { salePrice?: Prisma.Decimal | null } = {};
    if (dto.salePrice !== undefined) {
      if (dto.salePrice.trim() === '') {
        saleField = { salePrice: null };
      } else {
        const sp = new Prisma.Decimal(dto.salePrice).toDecimalPlaces(2);
        if (sp.lte(0) || sp.gte(basePrice)) {
          throw new BadRequestException(
            'salePrice must be a positive amount below the base price.',
          );
        }
        saleField = { salePrice: sp };
      }
    }

    const before = await this.prisma.productPrice.findUnique({ where: { productSlug: slug } });

    const row = await this.prisma.productPrice.upsert({
      where: { productSlug: slug },
      create: {
        productSlug: slug,
        basePrice,
        extraAccountPrice,
        currency,
        active: dto.active ?? true,
        updatedById: actorId,
        ...saleField,
      },
      update: {
        basePrice,
        extraAccountPrice,
        currency,
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        updatedById: actorId,
        ...saleField,
      },
    });

    await this.audit.log({
      userId: actorId,
      action: 'PRODUCT_PRICE_SET',
      entityType: 'ProductPrice',
      entityId: row.id,
      meta: {
        productSlug: slug,
        from: before
          ? {
              basePrice: money(before.basePrice),
              salePrice: before.salePrice ? money(before.salePrice) : null,
              extraAccountPrice: money(before.extraAccountPrice),
              currency: before.currency,
              active: before.active,
            }
          : null,
        to: {
          basePrice: money(row.basePrice),
          salePrice: row.salePrice ? money(row.salePrice) : null,
          extraAccountPrice: money(row.extraAccountPrice),
          currency: row.currency,
          active: row.active,
        },
      },
    });

    return toView(row);
  }
}
