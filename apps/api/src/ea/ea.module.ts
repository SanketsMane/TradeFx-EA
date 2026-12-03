import { Module } from '@nestjs/common';
import { EaController } from './ea.controller';
import { EaService } from './ea.service';
import { EaLivenessService } from './ea-liveness.service';

@Module({
  controllers: [EaController],
  providers: [EaService, EaLivenessService],
  exports: [EaService],
})
export class EaModule {}
