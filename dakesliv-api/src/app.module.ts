import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from './auth/auth.module';
import { BusinessUnitsModule } from './business-units/business-units.module';
import { ServicesModule } from './services/services.module';
import { BookingsModule } from './bookings/bookings.module';
import { HygieneModule } from './hygiene/hygiene.module';
import { EquipmentModule } from './equipment/equipment.module';
import { CostsModule } from './costs/costs.module';
import { CostEntry } from './costs/cost-entry.entity';
import { Equipment } from './equipment/equipment.entity';
import { PaymentsModule } from './payments/payments.module';
import { InvoicingModule } from './invoicing/invoicing.module';
import { FoundationModule } from './foundation/foundation.module';

import { User } from './auth/user.entity';
import { Staff } from './auth/staff.entity';
import { BusinessUnit } from './business-units/business-unit.entity';
import { Service } from './services/service.entity';
import { Zone } from './services/zone.entity';
import { HygieneLog } from './services/hygiene-log.entity';
import { Booking } from './bookings/booking.entity';
import { Payment } from './payments/payment.entity';
import { Invoice } from './invoicing/invoice.entity';
import { FoundationAllocation } from './foundation/foundation-allocation.entity';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [User,
        Staff, BusinessUnit, Service,
        Zone,
        HygieneLog,
        Equipment,
        CostEntry, Booking, Payment, Invoice, FoundationAllocation],
      synchronize: process.env.NODE_ENV !== 'production', // use migrations in production
    }),
    AuthModule,
    BusinessUnitsModule,
    ServicesModule,
    BookingsModule,
      HygieneModule,
      EquipmentModule,
      CostsModule,
    PaymentsModule,
    InvoicingModule,
    FoundationModule,
  ],
})
export class AppModule {}

