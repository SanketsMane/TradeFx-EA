import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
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
