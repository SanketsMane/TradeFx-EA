import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthPayload, CurrentUser } from '../common/decorators/current-user.decorator';
import { CheckoutService } from './checkout.service';
import { CreateOrderDto, QuoteDto } from './dto/checkout.dto';

/**
 * Customer self-serve checkout. Every route is scoped to the caller's own id,
 * and all money is computed server-side — a client-sent price is never trusted.
 */
@Roles(Role.CUSTOMER)
@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  /** Price a purchase, optionally applying a coupon code. */
  @Post('quote')
  @HttpCode(HttpStatus.OK)
  quote(@Body() dto: QuoteDto) {
    return this.checkout.quote(dto);
  }

  /** Create an order and a hosted crypto invoice; returns the payment URL. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthPayload) {
    return this.checkout.createOrder(user, dto);
  }

  @Get('orders')
  orders(@CurrentUser() user: AuthPayload) {
    return this.checkout.listOrders(user);
  }

  @Get('orders/:id')
  order(@Param('id') id: string, @CurrentUser() user: AuthPayload) {
    return this.checkout.getOrder(user, id);
  }
}
