import { Patch, Body, Controller, ForbiddenException, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CreateWalkInBookingDto } from './dto/create-walk-in-booking.dto';
import { BookingChannel } from './booking.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { StaffAuthGuard } from '../auth/staff-auth.guard';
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
      dto.waiverAccepted,      new Date(dto.scheduledAt),
      BookingChannel.ONLINE,
    );
  }

  @Post('walk-in')
  createWalkIn(@Body() dto: CreateWalkInBookingDto) {
    return this.bookings.createWalkIn(
      dto.customerPhone,
      dto.customerName,
      dto.serviceId,
      dto.zoneId,
      dto.address,
      dto.waiverAccepted ?? true,
      new Date(dto.scheduledAt),
      dto.staffId,
      dto.customerEmail,
    );
  }

    @Get('metrics/revenue-per-hour')
  revenuePerHour() {
    return this.bookings.getRevenuePerHour();
  }

    @Get('recurring')
  findRecurring() {
    return this.bookings.findRecurring();
  }

  @Get('today')
  findToday() {
    return this.bookings.findForToday();
  }

    @UseGuards(StaffAuthGuard)
  @Patch(':id/recurring')
  setRecurring(
    @Param('id') id: string,
    @Body() body: { recurring: boolean; recurrenceRule?: string },
  ) {
    return this.bookings.setRecurring(id, body.recurring, body.recurrenceRule);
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
  findForUnit(@Query('businessUnitId') businessUnitId: string) {
    return this.bookings.findForUnit(businessUnitId);
  }
}