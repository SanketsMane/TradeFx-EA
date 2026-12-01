import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsISO8601, IsNumber, IsOptional, IsString, Length, MaxLength, ValidateNested } from 'class-validator';

export class EaTradeItemDto {
  @IsString() @MaxLength(32) ticket!: string;
  @IsOptional() @IsString() @MaxLength(40) strategy?: string;
  @IsString() @MaxLength(32) symbol!: string;
  @IsIn(['BUY', 'SELL']) side!: 'BUY' | 'SELL';
  @IsNumber() lots!: number;
  @IsNumber() openPrice!: number;
  @IsISO8601() openTime!: string;
  @IsOptional() @IsNumber() sl?: number;
  @IsOptional() @IsNumber() tp?: number;
  @IsOptional() @IsNumber() closePrice?: number;
  @IsOptional() @IsISO8601() closeTime?: string;
  @IsOptional() @IsNumber() profit?: number;
  @IsOptional() @IsString() @MaxLength(16) reason?: string;
  @IsOptional() @IsBoolean() open?: boolean;
}

/** The EA posts new and closed trades in small batches. */
export class EaTradesDto {
  @IsString() @Length(6, 32) code!: string;
  @IsString() @MaxLength(32) login!: string;

  @IsArray() @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => EaTradeItemDto)
  trades!: EaTradeItemDto[];
}
