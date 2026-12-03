import { Controller, Get, Query } from '@nestjs/common';
import { OrderStatus, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CheckoutService } from './checkout.service';

const ORDER_STATUSES = new Set<string>(Object.values(OrderStatus));

/** Admin-only read view of every customer order (bot, add-on and VPS). */
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
@Controller('orders')
export class OrdersAdminController {
  constructor(private readonly checkout: CheckoutService) {}

  /** List all orders, newest first; `?status=` narrows to one OrderStatus. */
  @Get()
  list(@Query('status') status?: string) {
    const valid = status && ORDER_STATUSES.has(status) ? (status as OrderStatus) : undefined;
    return this.checkout.listAllOrders({ status: valid });
  }
}
