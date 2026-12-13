import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { BusinessUnit } from '../business-units/business-unit.entity';
import { Service } from '../services/service.entity';
import { Zone } from '../services/zone.entity';

config();

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [BusinessUnit, Service, Zone],
  synchronize: true,
});

type SeedUnit = {
  unit: { name: string; slug: string };
  services: { name: string; price: number; durationMinutes: number; tier?: number; isEvent?: boolean }[];
};

const units: SeedUnit[] = [
  {
    unit: { name: 'Grooming & Wellness', slug: 'grooming' },
    services: [
      { name: 'The Essential Call-Out',      price: 3500,  durationMinutes: 45,  tier: 1, isEvent: false },
      { name: 'The Signature Groom',         price: 5500,  durationMinutes: 75,  tier: 2, isEvent: false },
      { name: 'The Concierge Experience',    price: 9000,  durationMinutes: 120, tier: 3, isEvent: false },
      { name: 'The Tourist / Event Package', price: 12000, durationMinutes: 150, tier: 4, isEvent: true  },
    ],
  },
  {
    unit: { name: 'Catering & Event Management', slug: 'events' },
    services: [
      { name: 'Wedding planning package',          price: 250000, durationMinutes: 0 },
      { name: 'Corporate event package',           price: 120000, durationMinutes: 0 },
      { name: 'Catering only (per 100 guests)',    price: 80000,  durationMinutes: 0 },
      { name: 'Décor & event design',              price: 45000,  durationMinutes: 0 },
      { name: 'Full event coordination (day-of)',  price: 35000,  durationMinutes: 0 },
    ],
  },
  {
    unit: { name: 'VIP Security Solutions', slug: 'security' },
    services: [
      { name: 'Event security (per event, up to 8 hrs)',         price: 25000, durationMinutes: 480  },
      { name: 'VIP protection / executive security (per day)',   price: 15000, durationMinutes: 1440 },
      { name: 'Office & retail security (monthly)',              price: 60000, durationMinutes: 0    },
      { name: 'Security risk assessment',                        price: 10000, durationMinutes: 120  },
      { name: 'Bodyguard services (per day)',                    price: 12000, durationMinutes: 1440 },
    ],
  },
  {
    unit: { name: 'App & Website Development', slug: 'digital' },
    services: [
      { name: 'Business website',              price: 80000,  durationMinutes: 0 },
      { name: 'E-commerce website',            price: 150000, durationMinutes: 0 },
      { name: 'Mobile app (iOS & Android)',    price: 350000, durationMinutes: 0 },
      { name: 'Branding & marketing materials', price: 40000,  durationMinutes: 0 },
      { name: 'Website maintenance (monthly)', price: 8000,   durationMinutes: 0 },
    ],
  },
];

const zones = [
  { name: 'Zone 0',  label: 'Nyali Core',              areas: 'Nyali,Mkomani,Kongowea,Links Road', travelFee: '0.00',    minBooking: '3000.00',  sortOrder: 0 },
  { name: 'Zone 1',  label: 'North Coast Near',        areas: 'Bamburi,Shanzu,Mtwapa,Kikambala',   travelFee: '500.00',  minBooking: '3500.00',  sortOrder: 1 },
  { name: 'Zone 2a', label: 'Island (Kizingo/Tudor)',  areas: 'Kizingo,Tudor,Mombasa CBD',          travelFee: '1000.00', minBooking: '5000.00',  sortOrder: 2 },
  { name: 'Zone 2b', label: 'Vipingo Ridge',           areas: 'Vipingo Ridge',                       travelFee: '1500.00', minBooking: '5000.00',  sortOrder: 3 },
  { name: 'Zone 3',  label: 'South Coast',             areas: 'Likoni,Diani,Ukunda,Tiwi,Galu',      travelFee: '3000.00', minBooking: '15000.00', sortOrder: 4 },
  { name: 'Zone 4',  label: 'Satellite / Overnight',   areas: 'Watamu,Kilifi,Malindi',              travelFee: '0.00',    minBooking: '25000.00', sortOrder: 5 },
];

async function main() {
  await dataSource.initialize();
  console.log('Connected. Seeding...');

  const unitRepo = dataSource.getRepository(BusinessUnit);
  const serviceRepo = dataSource.getRepository(Service);
  const zoneRepo = dataSource.getRepository(Zone);

  for (const { unit, services } of units) {
    let bu = await unitRepo.findOneBy({ slug: unit.slug });
    if (!bu) {
      bu = await unitRepo.save(unitRepo.create(unit));
      console.log(`+ unit: ${unit.name}`);
    } else {
      console.log(`= unit: ${unit.name}`);
    }

    for (const svc of services) {
      const existing = await serviceRepo.findOneBy({ name: svc.name, businessUnit: { id: bu.id } });
      const payload = {
        name: svc.name,
        price: svc.price.toFixed(2),
        durationMinutes: svc.durationMinutes,
        tier: svc.tier ?? 0,
        isEvent: svc.isEvent ?? false,
      };
      if (existing) {
        Object.assign(existing, payload);
        await serviceRepo.save(existing);
      } else {
        await serviceRepo.save(serviceRepo.create({ ...payload, businessUnit: bu }));
      }
    }
    console.log(`  services synced: ${services.length}`);
  }

  for (const z of zones) {
    const existing = await zoneRepo.findOneBy({ name: z.name });
    if (existing) {
      Object.assign(existing, z);
      await zoneRepo.save(existing);
    } else {
      await zoneRepo.save(zoneRepo.create(z));
    }
  }
  console.log(`zones synced: ${zones.length}`);

  await dataSource.destroy();
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
