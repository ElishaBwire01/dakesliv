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
  const user = await repo.findOneBy({ phone: '+254700000888' });
  if (user && !user.email) {
    user.email = 'elishabwire563@gmail.com';
    await repo.save(user);
    console.log('✅ Updated user +254700000888 with email');
  } else {
    console.log('User already has email or not found');
  }
  await ds.destroy();
})();
