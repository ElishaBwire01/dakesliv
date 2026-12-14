import { IsUUID, IsDateString, IsOptional, IsString, MaxLength, IsBoolean } from 'class-validator';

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
  customerEmail?: string;

  @IsOptional()
  @IsString()
  staffId?: string;

  @IsOptional()
  @IsBoolean()
  waiverAccepted?: boolean;
}