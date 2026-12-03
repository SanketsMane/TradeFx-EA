import { Body, Controller, Get, Param, Put, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PricingService } from './pricing.service';
import { SetPriceDto } from './dto/set-price.dto';

@Controller('pricing')
export class PricingController {
  constructor(private readonly pricing: PricingService) {}

  /** Public: active product prices, for the marketing site + checkout. */
  @Public()
  @Get()
  listPublic() {
    return this.pricing.list(true);
  }

  /** Public: price a purchase of N accounts for one product. */
  @Public()
  @Get(':slug/quote')
  quote(@Param('slug') slug: string, @Query('accounts') accounts = '1') {
    return this.pricing.quote(slug, Number(accounts));
  }

  // -------- admin (ADMIN / SUPER_ADMIN) --------

  /** Admin: every row, including inactive ones, for the pricing editor. */
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Get('admin/all')
  listAll() {
    return this.pricing.list(false);
  }

  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Put(':slug')
  set(
    @Param('slug') slug: string,
    @Body() dto: SetPriceDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.pricing.set(slug, dto, userId);
  }
}
