import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { HygieneLog } from '../services/hygiene-log.entity';
import { Booking } from '../bookings/booking.entity';
import { Staff } from '../auth/staff.entity';
import { HygieneService } from './hygiene.service';
import { HygieneController } from './hygiene.controller';
import { StaffAuthGuard } from '../auth/staff-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([HygieneLog, Booking, Staff]),
    JwtModule.register({ secret: process.env.JWT_SECRET }),
  ],
  controllers: [HygieneController],
  providers: [HygieneService, StaffAuthGuard],
  exports: [HygieneService],
})
export class HygieneModule {}