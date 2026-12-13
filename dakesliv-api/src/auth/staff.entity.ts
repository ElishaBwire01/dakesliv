import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export enum StaffRole {
  OWNER = 'owner',
  UNIT_MANAGER = 'unit_manager',
  FRONT_DESK = 'front_desk',
}

@Entity('staff')
export class Staff {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  name: string;

  @Column()
  passwordHash: string;

  @Column({ type: 'enum', enum: StaffRole, default: StaffRole.FRONT_DESK })
  role: StaffRole;

  @Column({ type: 'uuid', nullable: true })
  businessUnitId: string | null;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;
}