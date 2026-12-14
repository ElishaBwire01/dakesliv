import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Equipment, EquipmentType } from './equipment.entity';
import { MailService } from '../auth/mail.service';

const SERVICE_INTERVAL_DAYS = 14; // PDF §7.3 — every 2 weeks

@Injectable()
export class EquipmentService {
  constructor(
    @InjectRepository(Equipment) private readonly items: Repository<Equipment>,
    private readonly mail: MailService,
  ) {}

  async list(): Promise<(Equipment & { daysUntilService: number | null; status: string })[]> {
    const rows = await this.items.find({ order: { isBackup: 'ASC', name: 'ASC' } });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return rows.map((r) => this.decorate(r, today));
  }

  async summary() {
    const items = await this.list();
    const active = items.filter((i) => i.isActive);
    return {
      total: active.length,
      overdue: active.filter((i) => i.status === 'overdue').length,
      due: active.filter((i) => i.status === 'due').length,
      ok: active.filter((i) => i.status === 'ok').length,
      hasBackup: active.some((i) => i.isBackup && i.isActive),
    };
  }

  async create(input: {
    name: string;
    type: EquipmentType;
    purchasedAt?: string;
    isBackup?: boolean;
    notes?: string;
  }): Promise<Equipment> {
    const now = new Date();

    const item = this.items.create({
      name: input.name,
      type: input.type,
      purchasedAt: input.purchasedAt ? new Date(input.purchasedAt) : now,
      lastServicedAt: null,
      nextServiceAt: null,
      isBackup: input.isBackup ?? false,
      isActive: true,
      notes: input.notes ?? null,
    });
    return this.items.save(item);
  }

  async markServiced(id: string): Promise<Equipment> {
    const item = await this.items.findOneBy({ id });
    if (!item) throw new NotFoundException('Equipment not found');
    const now = new Date();
    const next = new Date(now);
    next.setDate(next.getDate() + SERVICE_INTERVAL_DAYS);
    item.lastServicedAt = now;
    item.nextServiceAt = next;
    return this.items.save(item);
  }

  async retire(id: string): Promise<Equipment> {
    const item = await this.items.findOneBy({ id });
    if (!item) throw new NotFoundException('Equipment not found');
    item.isActive = false;
    return this.items.save(item);
  }

  private decorate(r: Equipment, today: Date) {
    if (!r.nextServiceAt) {
      return { ...r, daysUntilService: null, status: 'ok' };
    }
    const next = new Date(r.nextServiceAt);
    next.setHours(0, 0, 0, 0);
    const days = Math.round((next.getTime() - today.getTime()) / 86400000);
    let status = 'ok';
    if (days < 0) status = 'overdue';
    else if (days <= 3) status = 'due';
    return { ...r, daysUntilService: days, status };
  }

  // §7.3 — daily 8am reminder for equipment due within 3 days
  @Cron('0 8 * * *')
  async sendServicingReminderCron(): Promise<void> {
    const items = await this.list();
    const due = items.filter(
      (i) => i.isActive && (i.status === 'overdue' || i.status === 'due'),
    );
    if (due.length === 0) return;
    const to = process.env.SEED_OWNER_EMAIL || process.env.MAIL_FROM;
    if (!to) {
      console.warn('[Cron] No owner email configured — skipping servicing reminder.');
      return;
    }
    await this.mail.sendServicingReminder({
      to,
      items: due.map((i) => ({
        name: i.name,
        nextServiceAt: i.nextServiceAt ? new Date(i.nextServiceAt) : null,
        daysUntil: i.daysUntilService,
      })),
    });
    console.log(`[Cron] Sent servicing reminder for ${due.length} items`);
  }
  async unservice(id: string): Promise<Equipment> {
    const item = await this.items.findOneBy({ id });
    if (!item) throw new NotFoundException('Equipment not found');
    item.lastServicedAt = null;
    item.nextServiceAt = null;
    return this.items.save(item);
  }}