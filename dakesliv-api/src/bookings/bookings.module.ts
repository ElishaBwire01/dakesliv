import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Booking } from './booking.entity';
import { User } from '../auth/user.entity';
import { Service } from '../services/service.entity';
import { Zone } from '../services/zone.entity';
import { BookingsService } from './bookings.service';
import { MailService } from '../auth/mail.service';
import { BookingsController } from './bookings.controller';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Booking, User, Service, Zone]),
    JwtModule.register({ secret: process.env.JWT_SECRET }),
  ],
  controllers: [BookingsController],
  providers: [ MailService,BookingsService, JwtAuthGuard],
  exports: [BookingsService],
})
export class BookingsModule {}
