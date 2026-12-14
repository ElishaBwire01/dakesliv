import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking, BookingChannel, BookingStatus } from './booking.entity';
import { MailService } from '../auth/mail.service';
import { User } from '../auth/user.entity';
import { Service } from '../services/service.entity';
import { Zone } from '../services/zone.entity';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Service) private readonly services: Repository<Service>,
    @InjectRepository(Zone) private readonly zones: Repository<Zone>,
    private readonly mail: MailService,
  ) {}

  async createFromIds(
    userId: string,
    serviceId: string,
    zoneId: string,
    address: string,
    waiverAccepted: boolean,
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
      scheduledAt,
      channel,
      staffId,
      status: BookingStatus.PENDING,
    });
    return this.bookings.save(booking);
  }

  async createWalkIn(
    customerPhone: string,
    customerName: string | undefined,
    serviceId: string,
    zoneId: string,
    address: string,
    waiverAccepted: boolean,
    scheduledAt: Date,
    staffId?: string,
    customerEmail?: string,
  ): Promise<Booking> {
    const phone = customerPhone.trim();
    const emailLower = customerEmail?.trim().toLowerCase();

    // 1. Try to find by phone first
    let user = await this.users.findOneBy({ phone });

    // 2. If not found, try by email — merge phone + email accounts
    if (!user && emailLower) {
      user = await this.users.findOneBy({ email: emailLower });
      if (user && !user.phone) {
        user.phone = phone;
        user = await this.users.save(user);
      }
    }

    // 3. If still not found — create new user
    if (!user) {
      const newUser = new User();
      newUser.phone = phone;
      newUser.name = customerName ?? 'Walk-in Customer';
      if (emailLower) {
        newUser.email = emailLower;
      }
      user = await this.users.save(newUser);
    } else if (!user.email && emailLower) {
      // Existing user (by phone) has no email — add it
      user.email = emailLower;
      if (customerName?.trim() && !user.name) {
        user.name = customerName.trim();
      }
      user = await this.users.save(user);
    }


    const service = await this.services.findOneByOrFail({ id: serviceId });
    const zone = await this.zones.findOneByOrFail({ id: zoneId });

    if (!waiverAccepted) {
      throw new BadRequestException('Waiver must be accepted before booking.');
    }

    const total = parseFloat(service.price) + parseFloat(zone.travelFee);
    const min = parseFloat(zone.minBooking);
    if (total < min) {
      throw new BadRequestException(
        `Below minimum call-out for ${zone.name} (${zone.label}). ` +
        `Service + travel = KES ${total.toFixed(0)}, minimum = KES ${min.toFixed(0)}.`,
      );
    }

    const booking = new Booking();
    booking.user = user;
    booking.service = service;
    booking.zone = zone;
    booking.zoneId = zone.id;
    booking.address = address;
    booking.travelFee = zone.travelFee;
    booking.scheduledAt = scheduledAt;
    booking.channel = BookingChannel.WALK_IN;
    booking.staffId = staffId ?? '';
    booking.status = BookingStatus.CONFIRMED;
    booking.waiverAccepted = true;
    booking.waiverAcceptedAt = new Date();
    booking.waiverAccepted = true;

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
      .leftJoinAndSelect('booking.service', 'service')
      .leftJoinAndSelect('service.businessUnit', 'businessUnit')
      .leftJoinAndSelect('booking.user', 'user')
      .leftJoinAndSelect('booking.zone', 'zone')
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

  async getRevenuePerHour() {
    const rows = await this.findForToday();
    const hours = rows.reduce((sum, b) => sum + (b.service?.durationMinutes ?? 0) / 60, 0);
    const revenue = rows.reduce(
      (sum, b) =>
        sum + parseFloat(b.service?.price ?? '0') + parseFloat(b.travelFee ?? '0'),
      0,
    );
    return {
      bookings: rows.length,
      occupiedHours: Number(hours.toFixed(2)),
      revenue: revenue.toFixed(2),
      revenuePerHour: hours > 0 ? (revenue / hours).toFixed(2) : '0.00',
    };
  }
  // Ãƒâ€šÃ‚Â§3f ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â recurring bookings (fortnightly/monthly base-load clients)
  async findRecurring(): Promise<Booking[]> {
    return this.bookings
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.service', 'service')
      .leftJoinAndSelect('service.businessUnit', 'businessUnit')
      .leftJoinAndSelect('booking.user', 'user')
      .leftJoinAndSelect('booking.zone', 'zone')
      .where('booking.recurring = :r', { r: true })
      .orderBy('booking.scheduledAt', 'ASC')
      .getMany();
  }

  async setRecurring(bookingId: string, recurring: boolean, recurrenceRule?: string | null): Promise<Booking> {
    const booking = await this.bookings.findOneByOrFail({ id: bookingId });
    booking.recurring = recurring;
    booking.recurrenceRule = recurring ? (recurrenceRule ?? booking.recurrenceRule ?? 'FORTNIGHTLY') : null;
    return this.bookings.save(booking);
  }
  // Ãƒâ€šÃ‚Â§3f ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â daily cron at 06:00 that expands recurring bookings 14 days ahead
  @Cron('0 6 * * *')
  async expandRecurring(): Promise<void> {
    try {
      const recurring = await this.bookings.find({
        where: { recurring: true },
        relations: ['user', 'service', 'zone'],
      });

      const horizon = new Date();
      horizon.setDate(horizon.getDate() + 14);

      for (const b of recurring) {
        const rule = (b.recurrenceRule || 'FORTNIGHTLY').toUpperCase();
        const days = rule === 'MONTHLY' ? 30 : 14;
        const next = new Date(b.scheduledAt);
        while (next <= horizon) {
          next.setDate(next.getDate() + days);
        }
        const candidate = new Date(next);
        candidate.setDate(candidate.getDate() - days);
        if (candidate <= horizon && candidate > new Date()) {
          const exists = await this.bookings.findOneBy({
            user: { id: b.user.id },
            service: { id: b.service.id },
            scheduledAt: candidate,
          });
          if (!exists) {
            const fresh = this.bookings.create({
              user: b.user,
              service: b.service,
              zone: b.zone,
              zoneId: b.zoneId,
              address: b.address,
              travelFee: b.travelFee,
              scheduledAt: candidate,
              channel: b.channel,
              status: BookingStatus.PENDING,
              recurring: true,
              recurrenceRule: b.recurrenceRule,
            });
            await this.bookings.save(fresh);
            console.log(
              `[Cron] Created recurring booking for ${b.user.phone} Ã¢â‚¬â€ ${b.service.name} on ${candidate.toISOString()}`,
            );
          }
        }
      }
    } catch (err) {
      console.error('[Cron error]', err);
    }
  }
}
