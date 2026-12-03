import {
  IsBoolean,
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Admin Oxapay configuration. Every field is optional so the form can save a
 * subset: a key field is only written when present, and an empty string clears
 * it (see SettingsService.setOxapay). Secrets are encrypted at rest.
 */
export class SetOxapayDto {
  /** The Oxapay Merchant/Payment API key. Empty string clears it. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  merchantKey?: string;

  /** The Oxapay Payout/Account API key (for future payouts). Empty clears it. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  payoutKey?: string;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  sandbox?: boolean;

  /** Underpaid coverage percent, 0–60. */
  @IsOptional()
  @IsNumberString()
  underpaidCoverage?: string | null;

  /** Invoice lifetime in minutes (Oxapay allows 15–2880). */
  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(2880)
  lifetimeMinutes?: number;

  @IsOptional()
  @IsBoolean()
  feePaidByPayer?: boolean;

  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  callbackUrl?: string;

  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  returnUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  thanksMessage?: string;

  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  logoLightUrl?: string;

  @IsOptional()
  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(500)
  logoDarkUrl?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(light|dark)$/, { message: 'themeMode must be "light" or "dark"' })
  themeMode?: string;

  /** Brand colour, hex with or without '#'. */
  @IsOptional()
  @IsString()
  @Matches(/^#?[0-9a-fA-F]{6}$/, { message: 'orgColor must be a 6-digit hex colour' })
  orgColor?: string;
}
