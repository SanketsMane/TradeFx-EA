import { IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

/** Sent by the EA on startup and on each periodic re-check. */
export class EaVerifyDto {
  @IsString() @Length(6, 32)
  code!: string; // licence code (the customer typed it once into the EA)

  @IsString() @MaxLength(32)
  login!: string; // broker account number — read by the EA from the terminal, not typed

  @IsIn(['DEMO', 'REAL'])
  accountType!: 'DEMO' | 'REAL';

  @IsString() @MaxLength(120)
  server!: string; // broker server name, from the terminal

  @IsOptional() @IsString() @MaxLength(120)
  broker?: string;

  @IsOptional() @IsIn(['MT4', 'MT5'])
  platform?: 'MT4' | 'MT5';

  @IsOptional() @IsString() @MaxLength(20)
  eaVersion?: string;

  @IsOptional() @IsNumber()
  balance?: number;

  @IsOptional() @IsNumber()
  equity?: number;

  @IsOptional() @IsInt() @Min(0) @Max(100000)
  openPositions?: number;
}
