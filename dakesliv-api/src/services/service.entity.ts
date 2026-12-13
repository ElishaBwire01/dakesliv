import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { BusinessUnit } from '../business-units/business-unit.entity';

@Entity('services')
export class Service {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column('decimal', { precision: 10, scale: 2 })
  price: string;

  @Column({ type: 'int', default: 0 })
  durationMinutes: number;

  @Column({ type: 'int', default: 0 })
  tier: number;

  @Column({ type: 'boolean', default: false })
  isEvent: boolean;

  @ManyToOne(() => BusinessUnit, (unit) => unit.services)
  businessUnit: BusinessUnit;
}
