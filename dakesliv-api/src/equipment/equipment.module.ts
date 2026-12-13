import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Equipment } from './equipment.entity';
import { EquipmentService } from './equipment.service';
import { MailService } from '../auth/mail.service';
import { EquipmentController } from './equipment.controller';
import { StaffAuthGuard } from '../auth/staff-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Equipment]),
    JwtModule.register({ secret: process.env.JWT_SECRET }),
  ],
  controllers: [EquipmentController],
  providers: [ MailService,EquipmentService, StaffAuthGuard],
  exports: [EquipmentService],
})
export class EquipmentModule {}