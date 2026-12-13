import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Booking } from '../bookings/booking.entity';
import { Staff } from '../auth/staff.entity';

@Entity('hygiene_logs')
export class HygieneLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Booking, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'booking_id' })
  booking: Booking;

  @Column({ name: 'booking_id', unique: true })
  bookingId: string;

  @ManyToOne(() => Staff, { eager: true, nullable: true })
  @JoinColumn({ name: 'signed_by_id' })
  signedBy: Staff | null;

  @Column({ name: 'signed_by_id', nullable: true })
  signedById: string | null;

  // §7.1 a — single-use razor blades
  @Column({ type: 'int', default: 1 })
  bladesUsed: number;

  // §7.1 b — portable steriliser or UV cabinet
  @Column({ default: false })
  sterilised: boolean;

  // §7.1 c — sealed, labelled tool cases
  @Column({ default: false })
  sealedCases: boolean;

  // §7.1 d — fresh towels, laundered at 60°C minimum
  @Column({ default: false })
  freshTowels: boolean;

  // §7.1 e — pre-visit checklist (ventilation, workspace, skin screening)
  @Column({ default: false })
  preVisitCheck: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}