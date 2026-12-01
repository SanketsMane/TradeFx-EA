import { Module } from '@nestjs/common';
import { EaController } from './ea.controller';
import { EaService } from './ea.service';

@Module({
  controllers: [EaController],
  providers: [EaService],
  exports: [EaService],
})
export class EaModule {}
