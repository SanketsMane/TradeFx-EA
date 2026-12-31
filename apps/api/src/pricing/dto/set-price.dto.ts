import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator';

/**
 * Admin sets a product's price. Amounts arrive as decimal STRINGS (never JS
 * numbers) so no float ever touches a money value — they are parsed straight
 * into Prisma.Decimal. Up to 9 integer digits + 2 decimals.
 */
const MONEY = /^\d{1,9}(\.\d{1,2})?$/;
/** A money amount, OR an empty string meaning "clear the sale price". */
const MONEY_OR_EMPTY = /^(\d{1,9}(\.\d{1,2})?)?$/;

export class SetPriceDto {
  @Matches(MONEY, { message: 'basePrice must be a positive amount with up to 2 decimals' })
  basePrice!: string;

  @Matches(MONEY, {
    message: 'extraAccountPrice must be a positive amount with up to 2 decimals',
  })
  extraAccountPrice!: string;

  /**
   * Promotional sale price for the first account, charged to every buyer.
   * Omit to leave unchanged; send "" to clear the sale; otherwise a positive
   * amount that the service checks is below basePrice.
   */
  @IsOptional()
  @IsString()
  @Matches(MONEY_OR_EMPTY, {
    message: 'salePrice must be a positive amount with up to 2 decimals, or empty to clear',
  })
  salePrice?: string;

  /** ISO-4217 code, e.g. "USD". Defaults to the existing/row value. */
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
