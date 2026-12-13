import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Booking } from '../bookings/booking.entity';

@Entity('hygiene_logs')
export class HygieneLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Booking, { eager: true })
  booking: Booking;

  @Column({ type: 'int', default: 0 })
  bladesUsed: number;

  @Column({ type: 'boolean', default: false })
  sterilised: boolean;

  @Column({ nullable: true })
  signedBy: string;

  @CreateDateColumn()
  createdAt: Date;
}