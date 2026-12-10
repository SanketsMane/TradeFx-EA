import { Module } from '@nestjs/common';
import { EaController } from './ea.controller';
import { EaService } from './ea.service';
import { EaLivenessService } from './ea-liveness.service';
import { EaDecayService } from './ea-decay.service';

@Module({
  controllers: [EaController],
  providers: [EaService, EaLivenessService, EaDecayService],
  exports: [EaService],
})
export class EaModule {}
