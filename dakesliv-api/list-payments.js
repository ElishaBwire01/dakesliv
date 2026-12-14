const { DataSource } = require('typeorm');
const { Payment } = require('./dist/payments/payment.entity');
const { Booking } = require('./dist/bookings/booking.entity');
const { User } = require('./dist/auth/user.entity');
const { Service } = require('./dist/services/service.entity');
const { Zone } = require('./dist/services/zone.entity');
const { BusinessUnit } = require('./dist/business-units/business-unit.entity');
require('dotenv').config();

const ds = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Payment, Booking, User, Service, Zone, BusinessUnit],
  synchronize: false,
});

(async () => {
  await ds.initialize();
  const payments = await ds.getRepository(Payment).find({
    order: { createdAt: 'DESC' },
    take: 10,
  });
  payments.forEach(p => {
    console.log(`paymentId=${p.id} | amount=${p.amount} | status=${p.status} | method=${p.method} | bookingId=${p.booking?.id}`);
  });
  await ds.destroy();
})();
