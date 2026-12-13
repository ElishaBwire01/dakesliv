import { IsUUID, IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWalkInBookingDto {
  @IsUUID()
  serviceId: string;

  @IsUUID()
  zoneId: string;

  @IsString()
  @MaxLength(500)
  address: string;

  @IsDateString()
  scheduledAt: string;

  @IsString()
  customerPhone: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  staffId?: string;
}