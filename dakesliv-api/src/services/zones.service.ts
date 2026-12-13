import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Zone } from './zone.entity';

@Injectable()
export class ZonesService {
  constructor(
    @InjectRepository(Zone) private readonly zones: Repository<Zone>,
  ) {}

  findAll(): Promise<Zone[]> {
    return this.zones.find({ order: { sortOrder: 'ASC' } });
  }

  findOne(id: string): Promise<Zone> {
    return this.zones.findOneByOrFail({ id });
  }
}
