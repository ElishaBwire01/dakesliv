import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Service } from './service.entity';

@Controller('services')
export class ServicesController {
  constructor(@InjectRepository(Service) private readonly services: Repository<Service>) {}

  // Public — powers each /[unit] page's service list.
  @Get()
  findAll(@Query('businessUnitId') businessUnitId?: string) {
    if (businessUnitId) {
      return this.services.find({
        where: { businessUnit: { id: businessUnitId } },
        relations: ['businessUnit'],
      });
    }
    return this.services.find({ relations: ['businessUnit'] });
  }

  // Public — powers the booking page, which needs one service's name/price
  // and its business unit.
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const service = await this.services.findOne({
      where: { id },
      relations: ['businessUnit'],
    });
    if (!service) throw new NotFoundException('Service not found.');
    return service;
  }
}