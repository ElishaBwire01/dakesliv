import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CostCategory, CostEntry, CostFrequency } from './cost-entry.entity';

@Injectable()
export class CostsService {
  constructor(
    @InjectRepository(CostEntry) private readonly costs: Repository<CostEntry>,
  ) {}

  list(category?: CostCategory): Promise<CostEntry[]> {
    if (category) return this.costs.find({ where: { category }, order: { item: 'ASC' } });
    return this.costs.find({ order: { category: 'ASC', item: 'ASC' } });
  }

  async summary() {
    const all = await this.costs.find();
    const startup = all.filter((c) => c.category === CostCategory.STARTUP);
    const recurring = all.filter((c) => c.category === CostCategory.RECURRING);

    const startupTotal = startup.reduce((s, c) => s + parseFloat(c.amount), 0);
    // Normalise recurring to monthly
    const monthly = recurring.reduce((s, c) => {
      const amt = parseFloat(c.amount);
      const mult =
        c.frequency === CostFrequency.WEEKLY ? 4.33 :
        c.frequency === CostFrequency.ANNUAL ? 1 / 12 :
        c.frequency === CostFrequency.ONE_TIME ? 0 :
        1;
      return s + amt * mult;
    }, 0);

    return {
      startupCount: startup.length,
      recurringCount: recurring.length,
      startupTotal: startupTotal.toFixed(2),
      monthlyRecurring: monthly.toFixed(2),
      quarterlyRecurring: (monthly * 3).toFixed(2),
      annualRecurring: (monthly * 12).toFixed(2),
    };
  }

  async create(input: {
    category: CostCategory;
    item: string;
    amount: number;
    frequency: CostFrequency;
    notes?: string;
  }): Promise<CostEntry> {
    const entry = this.costs.create({
      category: input.category,
      item: input.item,
      amount: input.amount.toFixed(2),
      frequency: input.frequency,
      notes: input.notes ?? null,
    });
    return this.costs.save(entry);
  }

  async update(id: string, patch: Partial<{ item: string; amount: number; frequency: CostFrequency; notes: string }>): Promise<CostEntry> {
    const entry = await this.costs.findOneBy({ id });
    if (!entry) throw new NotFoundException('Cost entry not found');
    if (patch.item !== undefined) entry.item = patch.item;
    if (patch.amount !== undefined) entry.amount = patch.amount.toFixed(2);
    if (patch.frequency !== undefined) entry.frequency = patch.frequency;
    if (patch.notes !== undefined) entry.notes = patch.notes;
    return this.costs.save(entry);
  }

  async remove(id: string): Promise<void> {
    await this.costs.delete(id);
  }
}