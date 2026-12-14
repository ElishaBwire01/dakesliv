const { DataSource } = require('typeorm');
const { Equipment } = require('./dist/equipment/equipment.entity');
require('dotenv').config();
const ds = new DataSource({ type: 'postgres', url: process.env.DATABASE_URL, entities: [Equipment], synchronize: false });
(async () => {
  await ds.initialize();
  const repo = ds.getRepository(Equipment);
  await repo.createQueryBuilder().update(Equipment).set({ lastServicedAt: null, nextServiceAt: null }).execute();
  console.log('✅ All equipment reset to unserviced state');
  await ds.destroy();
})();
