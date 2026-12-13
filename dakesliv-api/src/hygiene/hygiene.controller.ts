import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { HygieneService } from './hygiene.service';
import { StaffAuthGuard } from '../auth/staff-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

class SignOffDto {
  @IsUUID()
  bookingId: string;

  @IsInt()
  @Min(1)
  bladesUsed: number;

  @IsBoolean()
  sterilised: boolean;

  @IsBoolean()
  sealedCases: boolean;

  @IsBoolean()
  freshTowels: boolean;

  @IsBoolean()
  preVisitCheck: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

@Controller('hygiene')
@UseGuards(StaffAuthGuard)
export class HygieneController {
  constructor(private readonly hygiene: HygieneService) {}

  @Get('today')
  listToday() {
    return this.hygiene.listToday();
  }

  @Get('summary')
  summary() {
    return this.hygiene.summary();
  }

  @Get(':bookingId')
  getByBooking(@Param('bookingId') bookingId: string) {
    return this.hygiene.getByBooking(bookingId);
  }

  @Post()
  signOff(@Body() dto: SignOffDto, @CurrentUser() user: { id: string }) {
    return this.hygiene.signOff({ ...dto, signedById: user.id });
  }
}