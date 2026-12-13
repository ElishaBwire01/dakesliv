import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum EquipmentType {
  CLIPPER = 'clipper',
  TRIMMER = 'trimmer',
  STERILISER = 'steriliser',
  RAZOR = 'razor',
  OTHER = 'other',
}

@Entity('equipment')
export class Equipment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: EquipmentType, default: EquipmentType.CLIPPER })
  type: EquipmentType;

  @Column({ type: 'date', nullable: true })
  purchasedAt: Date | null;

  @Column({ type: 'date', nullable: true })
  lastServicedAt: Date | null;

  @Column({ type: 'date', nullable: true })
  nextServiceAt: Date | null;

  // PDF §7.3 — at least one fully functional backup at all times
  @Column({ default: false })
  isBackup: boolean;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}