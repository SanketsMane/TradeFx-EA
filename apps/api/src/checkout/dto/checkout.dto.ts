import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { MAX_ACCOUNTS } from '../../pricing/pricing.service';

export class QuoteDto {
  @IsString()
  @MaxLength(60)
  productSlug!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_ACCOUNTS)
  accounts!: number;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  couponCode?: string;
}

export class CreateOrderDto extends QuoteDto {
  /** Client-supplied key so a double-submit does not create two orders. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  idempotencyKey?: string;
}

/**
 * An additional-account purchase for a product the customer already owns.
 * Priced at a fixed discount off the product's base price (no coupon).
 */
export class AddonQuoteDto {
  @IsString()
  @MaxLength(60)
  productSlug!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_ACCOUNTS)
  accounts!: number;
}

export class CreateAddonOrderDto extends AddonQuoteDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  idempotencyKey?: string;
}

/** Buy a Forex VPS subscription. Price is computed server-side from the plan. */
export class CreateVpsOrderDto {
  @IsIn(['W1', 'W2', 'W3', 'W4'])
  plan!: 'W1' | 'W2' | 'W3' | 'W4';

  @IsIn(['monthly', 'annual'])
  cycle!: 'monthly' | 'annual';

  @IsOptional()
  @IsString()
  @MaxLength(64)
  idempotencyKey?: string;
}
