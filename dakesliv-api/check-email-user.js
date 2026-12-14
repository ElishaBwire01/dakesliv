const { DataSource } = require('typeorm');
const { User } = require('./dist/auth/user.entity');
require('dotenv').config();
const ds = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [User],
  synchronize: false,
});
(async () => {
  await ds.initialize();
  const repo = ds.getRepository(User);
  const users = await repo.find({
    where: { email: 'elishabwire563@gmail.com' },
  });
  console.log(`Users with elishabwire563@gmail.com: ${users.length}`);
  users.forEach(u => {
    console.log(`  id=${u.id} | phone=${u.phone} | name=${u.name} | created=${u.createdAt}`);
  });
  await ds.destroy();
})();
