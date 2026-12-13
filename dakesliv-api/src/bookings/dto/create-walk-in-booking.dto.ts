import { IsUUID, IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWalkInBookingDto {
  @IsUUID()
  userId: string;

  @IsUUID()
  serviceId: string;

  @IsUUID()
  zoneId: string;

  @IsDateString()
  scheduledAt: string;

  @IsString()
  @MaxLength(500)
  address: string;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsString()
  staffId?: string;
}
