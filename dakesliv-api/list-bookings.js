const { DataSource } = require('typeorm');
const { Booking } = require('./dist/bookings/booking.entity');
const { User } = require('./dist/auth/user.entity');
const { Service } = require('./dist/services/service.entity');
const { Zone } = require('./dist/services/zone.entity');
const { BusinessUnit } = require('./dist/business-units/business-unit.entity');
require('dotenv').config();

const ds = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Booking, User, Service, Zone, BusinessUnit],
  synchronize: false,
});

(async () => {
  await ds.initialize();
  const bookings = await ds.getRepository(Booking).find({
    order: { createdAt: 'DESC' },
    take: 15,
    relations: ['user', 'service'],
  });
  bookings.forEach(b => {
    console.log(`id=${b.id} | status=${b.status} | channel=${b.channel} | service=${b.service?.name} | price=${b.service?.price} | user=${b.user?.email || b.user?.phone}`);
  });
  await ds.destroy();
})();
