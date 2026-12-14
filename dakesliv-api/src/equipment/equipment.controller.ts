import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { EquipmentService } from './equipment.service';
import { EquipmentType } from './equipment.entity';
import { StaffAuthGuard } from '../auth/staff-auth.guard';

class CreateEquipmentDto {
  @IsString()
  name: string;

  @IsEnum(EquipmentType)
  type: EquipmentType;

  @IsOptional()
  @IsString()
  purchasedAt?: string;

  @IsOptional()
  @IsBoolean()
  isBackup?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

@Controller('equipment')
@UseGuards(StaffAuthGuard)
export class EquipmentController {
  constructor(private readonly equipment: EquipmentService) {}

  @Get()
  list() {
    return this.equipment.list();
  }

  @Get('summary')
  summary() {
    return this.equipment.summary();
  }

  @Post()
  create(@Body() dto: CreateEquipmentDto) {
    return this.equipment.create(dto);
  }

  @Patch(':id/serviced')
  markServiced(@Param('id') id: string) {
    return this.equipment.markServiced(id);
  }

  @Patch(':id/unserviced')
  unservice(@Param('id') id: string) {
    return this.equipment.unservice(id);
  }

  @Patch(':id/retire')
  retire(@Param('id') id: string) {
    return this.equipment.retire(id);
  }
}