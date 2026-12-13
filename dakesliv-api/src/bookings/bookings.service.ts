import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingChannel, BookingStatus } from './booking.entity';
import { User } from '../auth/user.entity';
import { Service } from '../services/service.entity';
import { Zone } from '../services/zone.entity';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Service) private readonly services: Repository<Service>,
    @InjectRepository(Zone) private readonly zones: Repository<Zone>,
  ) {}

  async createFromIds(
    userId: string,
    serviceId: string,
    zoneId: string,
    address: string,
    waiverAccepted: boolean,
    skinConditions: string | null | undefined,
    recurring: boolean | undefined,
    recurrenceRule: string | null | undefined,
    scheduledAt: Date,
    channel: BookingChannel = BookingChannel.ONLINE,
    staffId?: string,
  ): Promise<Booking> {
    const user = await this.users.findOneByOrFail({ id: userId });
    const service = await this.services.findOneByOrFail({ id: serviceId });
    const zone = await this.zones.findOneByOrFail({ id: zoneId });

    if (!waiverAccepted) {
      throw new BadRequestException('Waiver must be accepted before booking.');
    }

    // ---- Minimum call-out enforcement (research report §2.3) ----
    const total = parseFloat(service.price) + parseFloat(zone.travelFee);
    const min = parseFloat(zone.minBooking);
    if (total < min) {
      throw new BadRequestException(
        `Below minimum call-out for ${zone.name} (${zone.label}). ` +
        `Service + travel = KES ${total.toFixed(0)}, minimum = KES ${min.toFixed(0)}.`,
      );
    }

    const booking = this.bookings.create({
      user,
      service,
      zone,
      zoneId: zone.id,
      address,
      travelFee: zone.travelFee,
      waiverAccepted,
      waiverAcceptedAt: waiverAccepted ? new Date() : null,
      skinConditions: skinConditions ?? null,
      recurring: recurring ?? false,
      recurrenceRule: recurrenceRule ?? null,
      scheduledAt,
      channel,
      staffId,
      status: BookingStatus.PENDING,
    });
    return this.bookings.save(booking);
  }

  findOne(id: string): Promise<Booking> {
    return this.bookings.findOneByOrFail({ id });
  }

  findForToday(): Promise<Booking[]> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return this.bookings
      .createQueryBuilder('booking')
      .where('booking.scheduledAt BETWEEN :start AND :end', { start, end })
      .orderBy('booking.scheduledAt', 'ASC')
      .getMany();
  }

  findForUnit(businessUnitId: string): Promise<Booking[]> {
    return this.bookings
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.service', 'service')
      .where('service.businessUnitId = :businessUnitId', { businessUnitId })
      .getMany();
  }

  async markConfirmed(bookingId: string): Promise<void> {
    await this.bookings.update(bookingId, { status: BookingStatus.CONFIRMED });
  }
}
