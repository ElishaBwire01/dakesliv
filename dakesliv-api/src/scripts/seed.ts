import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { BusinessUnit } from '../business-units/business-unit.entity';
import { Service } from '../services/service.entity';
import { Zone } from '../services/zone.entity';
import { Staff, StaffRole } from '../auth/staff.entity';
import { Equipment, EquipmentType } from '../equipment/equipment.entity';
import { CostEntry, CostCategory, CostFrequency } from '../costs/cost-entry.entity';
import * as bcrypt from 'bcrypt';

config();

const dataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [BusinessUnit, Service, Zone, Equipment, CostEntry, Staff],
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

    // Seed staff owner
  const staffRepo = dataSource.getRepository(Staff);
  const ownerEmail = process.env.SEED_OWNER_EMAIL || 'owner@dakesliv.com';
  const ownerPassword = process.env.SEED_OWNER_PASSWORD || 'changeme123';
  const ownerName = process.env.SEED_OWNER_NAME || 'Dakesliv Owner';
  const existingOwner = await staffRepo.findOneBy({ email: ownerEmail });
  if (!existingOwner) {
    const passwordHash = await bcrypt.hash(ownerPassword, 10);
    await staffRepo.save(staffRepo.create({
      email: ownerEmail,
      name: ownerName,
      passwordHash,
      role: StaffRole.OWNER,
      isActive: true,
    }));
    console.log(`+ staff owner: ${ownerEmail}`);
  } else {
    console.log(`= staff owner: ${ownerEmail}`);
  }


  // Seed equipment (PDF §4.1, §7.3)
  const eqRepo = dataSource.getRepository(Equipment);
  const today = new Date();
  const in14 = new Date(today); in14.setDate(in14.getDate() + 14);
  const equipment = [
    { name: 'Wahl 1400 primary', type: EquipmentType.CLIPPER, isBackup: false, notes: 'Professional-grade primary clipper' },
    { name: 'Wahl backup clipper', type: EquipmentType.CLIPPER, isBackup: true, notes: 'Essential redundancy — PDF §7.3' },
    { name: 'Beard trimmer', type: EquipmentType.TRIMMER, isBackup: false, notes: null },
    { name: 'Straight razor kit', type: EquipmentType.RAZOR, isBackup: false, notes: 'Single-use blades only' },
    { name: 'UV steriliser cabinet', type: EquipmentType.STERILISER, isBackup: false, notes: 'Portable UV steriliser — PDF §7.1b' },
  ];
  for (const e of equipment) {
    const exists = await eqRepo.findOneBy({ name: e.name });
    if (!exists) {
      await eqRepo.save(eqRepo.create({
        ...e,
        purchasedAt: today,
        lastServicedAt: today,
        nextServiceAt: in14,
        isActive: true,
      }));
    }
  }
  console.log(`equipment synced: ${equipment.length}`);

  // Seed costs (PDF §4.1 startup, §4.2 recurring)
  const costRepo = dataSource.getRepository(CostEntry);
  const costs = [
    // §4.1 Startup
    { category: CostCategory.STARTUP, item: 'Wahl 1400 primary clipper', amount: '12500.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Backup clipper', amount: '5000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Straight razor kit + blades', amount: '3000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Combs, brushes, capes', amount: '3000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Portable steriliser / UV cabinet', amount: '5000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Towels (hot/cold)', amount: '2000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Initial consumables', amount: '2500.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Branding / carry case', amount: '15000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Insurance (annual)', amount: '20000.00', frequency: CostFrequency.ANNUAL },
    { category: CostCategory.STARTUP, item: 'Business registration & permits', amount: '15000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Initial marketing (photos, social)', amount: '8000.00', frequency: CostFrequency.ONE_TIME },
    { category: CostCategory.STARTUP, item: 'Working capital buffer', amount: '30000.00', frequency: CostFrequency.ONE_TIME },
    // §4.2 Recurring
    { category: CostCategory.RECURRING, item: 'Machine servicing', amount: '1000.00', frequency: CostFrequency.MONTHLY },
    { category: CostCategory.RECURRING, item: 'Consumables (spirit, shave cream, etc.)', amount: '4000.00', frequency: CostFrequency.MONTHLY },
    { category: CostCategory.RECURRING, item: 'Laundry (towels/capes)', amount: '3000.00', frequency: CostFrequency.MONTHLY },
    { category: CostCategory.RECURRING, item: 'Fuel / transport / ferry', amount: '8000.00', frequency: CostFrequency.MONTHLY },
    { category: CostCategory.RECURRING, item: 'Insurance (amortised)', amount: '1875.00', frequency: CostFrequency.MONTHLY },
    { category: CostCategory.RECURRING, item: 'Phone/data/booking software', amount: '2250.00', frequency: CostFrequency.MONTHLY },
    { category: CostCategory.RECURRING, item: 'Marketing (ongoing)', amount: '3500.00', frequency: CostFrequency.MONTHLY },
  ];
  for (const cost of costs) {
    const exists = await costRepo.findOneBy({ item: cost.item });
    if (!exists) await costRepo.save(costRepo.create(cost));
  }
  console.log(`costs synced: ${costs.length}`);
await dataSource.destroy();
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
