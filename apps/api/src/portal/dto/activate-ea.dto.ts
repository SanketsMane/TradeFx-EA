import { IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/**
 * Activates a self-installed Expert Advisor on a MetaTrader account.
 *
 * The customer only gives us the account NUMBER and whether it is a demo or a
 * real account — never a password, and not the broker server (the EA reports
 * that itself on first verify). We bind one of the customer's own available
 * licences for the chosen product to this account.
 */
export class ActivateEaDto {
  @IsString()
  @MaxLength(60)
  productSlug!: string;

  /** The MetaTrader account login/number, digits only. */
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[0-9]+$/, { message: 'Account number must be digits only.' })
  accountLogin!: string;

  @IsIn(['DEMO', 'REAL'])
  accountType!: 'DEMO' | 'REAL';
}
