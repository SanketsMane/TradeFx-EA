import { Body, Controller, Get, Ip, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { EaService } from './ea.service';
import { EaVerifyDto } from './dto/ea-verify.dto';
import { EaTradesDto } from './dto/ea-trades.dto';
import { ShowcaseToggleDto } from './dto/showcase-toggle.dto';

@Controller('ea')
export class EaController {
  constructor(private readonly ea: EaService) {}

  // ---- called by the Expert Advisor (no login; validated by licence code) ----

  /** Startup + hourly re-check. Returns allow/deny; binds the licence on first use. */
  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('verify')
  verify(@Body() dto: EaVerifyDto, @Ip() ip: string) {
    return this.ea.verify(dto, ip);
  }

  /** Frequent lightweight ping so the monitor shows live balance/equity. */
  @Public()
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Post('heartbeat')
  heartbeat(@Body() dto: EaVerifyDto, @Ip() ip: string) {
    return this.ea.verify(dto, ip);
  }

  /** The EA reports its trades here; stored for monitoring and AI retraining. */
  @Public()
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Post('trades')
  trades(@Body() dto: EaTradesDto) {
    return this.ea.ingestTrades(dto);
  }

  // ---- admin monitor (staff-only by the global guard) ------------------------

  @Get('activations')
  activations() {
    return this.ea.listActivations();
  }

  @Get('activations/:id/trades')
  activationTrades(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.ea.recentTrades(id, limit ? parseInt(limit, 10) : 200);
  }

  /** Make this activation the public performance showcase (or clear it). */
  @Patch('activations/:id/showcase')
  setShowcase(
    @Param('id') id: string,
    @Body() dto: ShowcaseToggleDto,
    @CurrentUser('sub') actorId: string,
  ) {
    return this.ea.setShowcase(id, dto.on, actorId);
  }
}
