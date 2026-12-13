import { IsUUID, IsDateString, IsString, IsBoolean, IsOptional, MaxLength } from 'class-validator';

export class CreateBookingDto {
  @IsUUID()
  serviceId: string;

  @IsUUID()
  zoneId: string;

  @IsDateString()
  scheduledAt: string;

  @IsString()
  @MaxLength(500)
  address: string;

  @IsBoolean()
  waiverAccepted: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  skinConditions?: string;

  @IsOptional()
  @IsBoolean()
  recurring?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  recurrenceRule?: string;
}