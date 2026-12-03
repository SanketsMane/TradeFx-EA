import { Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { CouponsModule } from '../coupons/coupons.module';
import { OxapayModule } from '../oxapay/oxapay.module';
import { CheckoutService } from './checkout.service';
import { CheckoutController } from './checkout.controller';
import { PaymentsController } from './payments.controller';
import { OrdersAdminController } from './orders-admin.controller';

@Module({
  imports: [PricingModule, CouponsModule, OxapayModule],
  controllers: [CheckoutController, PaymentsController, OrdersAdminController],
  providers: [CheckoutService],
})
export class CheckoutModule {}
