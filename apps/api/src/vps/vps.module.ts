import { Module } from '@nestjs/common';
import { VpsService } from './vps.service';
import { VpsAdminController, VpsPortalController } from './vps.controller';

/**
 * Forex VPS provisioning. Purchase runs through CheckoutModule (Oxapay); this
 * module exposes the customer's VPS status and the admin fulfilment tools.
 * Crypto/Mail/Notifications/Audit/Prisma are all global providers.
 */
@Module({
  controllers: [VpsPortalController, VpsAdminController],
  providers: [VpsService],
})
export class VpsModule {}
