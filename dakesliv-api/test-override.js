const { DataSource } = require('typeorm');
const { Equipment } = require('./dist/equipment/equipment.entity');
require('dotenv').config();
const ds = new DataSource({ type: 'postgres', url: process.env.DATABASE_URL, entities: [Equipment], synchronize: false });
(async () => {
  await ds.initialize();
  const repo = ds.getRepository(Equipment);
  const item = await repo.findOneBy({ name: 'Beard trimmer' });
  if (item) {
    item.nextServiceAt = new Date('2026-12-20');
    await repo.save(item);
    console.log('Set Beard trimmer nextServiceAt = 2026-12-20');
  }
  await ds.destroy();
})();
