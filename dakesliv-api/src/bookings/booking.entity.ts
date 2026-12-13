import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../auth/user.entity';
import { Service } from '../services/service.entity';
import { Zone } from '../services/zone.entity';

export enum BookingStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}

export enum BookingChannel {
  ONLINE = 'online',
  WALK_IN = 'walk_in',
}

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @ManyToOne(() => Service, { eager: true })
  service: Service;

  @ManyToOne(() => Zone, { eager: true, nullable: true })
  zone: Zone | null;

  @Column({ nullable: true })
  zoneId: string;

  @Column({ nullable: true })
  address: string;

  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  travelFee: string;

  @Column({ type: 'timestamptz' })
  scheduledAt: Date;

  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING })
  status: BookingStatus;

  @Column({ type: 'enum', enum: BookingChannel, default: BookingChannel.ONLINE })
  channel: BookingChannel;

  @Column({ nullable: true })
  staffId: string;

  @CreateDateColumn()
  createdAt: Date;

  // ---- Compliance / recurring (research report §7.2, §7.1e, §3f) ----

  @Column({ type: 'boolean', default: false })
  waiverAccepted: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  waiverAcceptedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  skinConditions: string | null;

  @Column({ type: 'boolean', default: false })
  recurring: boolean;

  @Column({ type: 'text', nullable: true })
  recurrenceRule: string | null;}
