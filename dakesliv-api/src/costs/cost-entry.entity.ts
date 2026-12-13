import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum CostCategory {
  STARTUP = 'startup',
  RECURRING = 'recurring',
}

export enum CostFrequency {
  ONE_TIME = 'one_time',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  ANNUAL = 'annual',
}

@Entity('cost_entries')
export class CostEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: CostCategory })
  category: CostCategory;

  @Column()
  item: string;

  @Column('decimal', { precision: 10, scale: 2 })
  amount: string;

  @Column({ type: 'enum', enum: CostFrequency })
  frequency: CostFrequency;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}