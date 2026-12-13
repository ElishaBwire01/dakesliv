import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Service } from './service.entity';
import { Zone } from './zone.entity';
import { ServicesController } from './services.controller';
import { ZonesService } from './zones.service';
import { ZonesController } from './zones.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Service, Zone])],
  controllers: [ServicesController, ZonesController],
  providers: [ZonesService],
  exports: [ZonesService],
})
export class ServicesModule {}
