import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/** Admin delivers the VPS login. The password is encrypted before storage. */
export class ProvisionVpsDto {
  @IsString()
  @MaxLength(255)
  host!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  port!: number;

  @IsString()
  @MaxLength(255)
  username!: string;

  @IsString()
  @MaxLength(255)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  /** Optional override for the subscription end date (ISO-8601). */
  @IsOptional()
  @IsISO8601()
  expiresAt?: string;
}

export class VpsStatusDto {
  @IsIn(['ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED'])
  status!: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';
}
