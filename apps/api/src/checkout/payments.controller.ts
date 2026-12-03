import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { CheckoutService } from './checkout.service';

/**
 * Inbound gateway callbacks. Public (no JWT) by design — authenticity comes from
 * the HMAC signature over the raw body, verified in CheckoutService. The raw
 * bytes are required for that check, so this reads req.rawBody, not a parsed DTO.
 */
@Controller('payments')
export class PaymentsController {
  constructor(private readonly checkout: CheckoutService) {}

  @Public()
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Post('oxapay/webhook')
  @HttpCode(HttpStatus.OK)
  async oxapayWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('hmac') hmac: string | undefined,
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : '';
    return this.checkout.handleWebhook(raw, hmac);
  }
}
