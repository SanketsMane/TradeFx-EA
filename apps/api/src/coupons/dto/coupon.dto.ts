import {
  IsBoolean,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/** Money as an exact decimal string — never a float. Up to 2 dp. */
const MONEY = /^\d{1,9}(\.\d{1,2})?$/;

export class CreateCouponDto {
  @IsString()
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/, {
    message: 'code must be 3–32 letters, digits, hyphen or underscore',
  })
  code!: string;

  /** Omit (or null) for a coupon that applies to any product. */
  @IsOptional()
  @IsString()
  @MaxLength(60)
  productSlug?: string | null;

  /** The base price this coupon sets for the first account. */
  @IsString()
  @Matches(MONEY, { message: 'priceOverride must be a positive amount with up to 2 decimals' })
  priceOverride!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]{3}$/, { message: 'currency must be a 3-letter code' })
  currency?: string;

  /** ISO date-time; omit for no expiry. */
  @IsOptional()
  @IsISO8601()
  expiresAt?: string;

  /** Omit for unlimited redemptions. */
  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}

export class UpdateCouponDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  productSlug?: string | null;

  @IsOptional()
  @IsString()
  @Matches(MONEY, { message: 'priceOverride must be a positive amount with up to 2 decimals' })
  priceOverride?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]{3}$/, { message: 'currency must be a 3-letter code' })
  currency?: string;

  @IsOptional()
  @IsISO8601()
  expiresAt?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  note?: string;
}
