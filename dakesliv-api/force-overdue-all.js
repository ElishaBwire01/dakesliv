const { DataSource } = require('typeorm');
const { Equipment } = require('./dist/equipment/equipment.entity');
require('dotenv').config();
const ds = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Equipment],
  synchronize: false,
});
(async () => {
  await ds.initialize();
  const repo = ds.getRepository(Equipment);
  await repo.createQueryBuilder()
    .update(Equipment)
    .set({ nextServiceAt: () => "now() - interval '5 days'" })
    .where("isActive = true")
    .execute();
  console.log('✅ All active equipment set to overdue');
  await ds.destroy();
})();
