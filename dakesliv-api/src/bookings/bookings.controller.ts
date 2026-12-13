import { Body, Controller, ForbiddenException, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateWalkInBookingDto } from './dto/create-walk-in-booking.dto';
import { BookingChannel } from './booking.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateBookingDto, @CurrentUser() user: { id: string }) {
    return this.bookings.createFromIds(
      user.id,
      dto.serviceId,
      dto.zoneId,
      dto.address,
      dto.waiverAccepted,
      dto.skinConditions,
      dto.recurring,
      dto.recurrenceRule,      new Date(dto.scheduledAt),
      BookingChannel.ONLINE,
    );
  }

  @Post('walk-in')
  createWalkIn(@Body() dto: CreateWalkInBookingDto) {
    return this.bookings.createFromIds(
      dto.userId,
      dto.serviceId,
      dto.zoneId,
      dto.address,
      true,
      undefined,
      undefined,
      undefined,      new Date(dto.scheduledAt),
      BookingChannel.WALK_IN,
      dto.staffId,
    );
  }

  @Get('today')
  findToday() {
    return this.bookings.findForToday();
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async findOneForUser(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const booking = await this.bookings.findOne(id);
    if (booking.user.id !== user.id) {
      throw new ForbiddenException("That booking doesn't belong to you.");
    }
    return booking;
  }

  @Get()
  @Get('metrics/revenue-per-hour')
  async revenuePerHour() {
    const rows = await this.bookings.findForToday();
    const hours = rows.reduce((sum, b) => sum + (b.service?.durationMinutes ?? 0) / 60, 0);
    const revenue = rows.reduce(
      (sum, b) => sum + parseFloat(b.service?.price ?? '0') + parseFloat(b.travelFee ?? '0'),
      0,
    );
    return {
      bookings: rows.length,
      occupiedHours: Number(hours.toFixed(2)),
      revenue: revenue.toFixed(2),
      revenuePerHour: hours > 0 ? (revenue / hours).toFixed(2) : '0.00',
    };
  }

  findForUnit(@Query('businessUnitId') businessUnitId: string) {
    return this.bookings.findForUnit(businessUnitId);
  }
}
