import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { CopiersModule } from '../copiers/copiers.module';
import { AgreementsModule } from '../agreements/agreements.module';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';

@Module({
  imports: [AccountsModule, CopiersModule, AgreementsModule],
  controllers: [PortalController],
  providers: [PortalService],
})
export class PortalModule {}
