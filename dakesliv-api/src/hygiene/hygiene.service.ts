import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { HygieneLog } from '../services/hygiene-log.entity';
import { Booking } from '../bookings/booking.entity';
import { BookingStatus } from '../bookings/booking.entity';

export type SignOffInput = {
  bookingId: string;
  bladesUsed: number;
  sterilised: boolean;
  sealedCases: boolean;
  freshTowels: boolean;
  preVisitCheck: boolean;
  notes?: string;
  signedById?: string;
};

@Injectable()
export class HygieneService {
  constructor(
    @InjectRepository(HygieneLog) private readonly logs: Repository<HygieneLog>,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
  ) {}

  async listToday() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const bookings = await this.bookings.find({
      where: { scheduledAt: Between(start, end) },
      order: { scheduledAt: 'ASC' },
    });

    const bookingIds = bookings.map((b) => b.id);
    const logs = bookingIds.length
      ? await this.logs.find({ where: bookingIds.map((id) => ({ bookingId: id })) })
      : [];
    const logByBooking = new Map(logs.map((l) => [l.bookingId, l]));

    const now = new Date();
    return bookings.map((b) => {
      const log = logByBooking.get(b.id) ?? null;
      const hoursSince = (now.getTime() - new Date(b.scheduledAt).getTime()) / 36e5;
      const overdue = !log && b.status === BookingStatus.CONFIRMED && hoursSince > 2;
      return { booking: b, hygieneLog: log, overdue };
    });
  }

  async getByBooking(bookingId: string) {
    return this.logs.findOneBy({ bookingId });
  }

  async signOff(input: SignOffInput): Promise<HygieneLog> {
    const booking = await this.bookings.findOneBy({ id: input.bookingId });
    if (!booking) throw new NotFoundException('Booking not found');

    const existing = await this.logs.findOneBy({ bookingId: input.bookingId });
    if (existing) {
      throw new BadRequestException('This booking is already signed off.');
    }

    const log = this.logs.create({
      bookingId: input.bookingId,
      signedById: input.signedById ?? null,
      bladesUsed: input.bladesUsed,
      sterilised: input.sterilised,
      sealedCases: input.sealedCases,
      freshTowels: input.freshTowels,
      preVisitCheck: input.preVisitCheck,
      notes: input.notes ?? null,
    });
    return this.logs.save(log);
  }

  async summary() {
    const rows = await this.listToday();
    const total = rows.length;
    const signed = rows.filter((r) => r.hygieneLog).length;
    const pending = total - signed;
    const overdue = rows.filter((r) => r.overdue).length;
    return { total, signed, pending, overdue };
  }
}