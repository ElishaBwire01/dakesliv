import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { CostsService } from './costs.service';
import { CostCategory, CostFrequency } from './cost-entry.entity';
import { StaffAuthGuard } from '../auth/staff-auth.guard';

class CreateCostDto {
  @IsEnum(CostCategory)
  category: CostCategory;

  @IsString()
  item: string;

  @IsNumber()
  amount: number;

  @IsEnum(CostFrequency)
  frequency: CostFrequency;

  @IsOptional()
  @IsString()
  notes?: string;
}

class UpdateCostDto {
  @IsOptional() @IsString() item?: string;
  @IsOptional() @IsNumber() amount?: number;
  @IsOptional() @IsEnum(CostFrequency) frequency?: CostFrequency;
  @IsOptional() @IsString() notes?: string;
}

@Controller('costs')
@UseGuards(StaffAuthGuard)
export class CostsController {
  constructor(private readonly costs: CostsService) {}

  @Get()
  list(@Query('category') category?: CostCategory) {
    return this.costs.list(category);
  }

  @Get('summary')
  summary() {
    return this.costs.summary();
  }

  @Post()
  create(@Body() dto: CreateCostDto) {
    return this.costs.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCostDto) {
    return this.costs.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.costs.remove(id);
  }
}