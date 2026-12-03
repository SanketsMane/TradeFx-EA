import { Module } from '@nestjs/common';
import { OxapayService } from './oxapay.service';

/**
 * SettingsService is @Global, so the client only needs to export itself.
 */
@Module({
  providers: [OxapayService],
  exports: [OxapayService],
})
export class OxapayModule {}
