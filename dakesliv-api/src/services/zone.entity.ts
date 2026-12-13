import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('zones')
export class Zone {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column()
  label: string;

  @Column({ type: 'text', default: '' })
  areas: string;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  travelFee: string;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  minBooking: string;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;
}
