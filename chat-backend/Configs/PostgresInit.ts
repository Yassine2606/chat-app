import { Sequelize } from 'sequelize';
import { 
  POSTGRES_HOST, 
  POSTGRES_PORT, 
  POSTGRES_USER, 
  POSTGRES_PASSWORD, 
  POSTGRES_DB 
} from './vars';

console.log(`Connecting to PostgreSQL at ${POSTGRES_HOST}:${POSTGRES_PORT}`);
console.log(`Database: ${POSTGRES_DB}, User: ${POSTGRES_USER}`);

const sequelize = new Sequelize({
  dialect: 'postgres',
  host: POSTGRES_HOST,
  port: POSTGRES_PORT,
  username: POSTGRES_USER,
  password: POSTGRES_PASSWORD,
  database: POSTGRES_DB,
  logging: false,
  retry: {
    max: 5,
  },
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

export async function init() {
  let retries = 5;
  while (retries > 0) {
    try {
      // Load all models
      await import('../Models/PostgreSQL');

      // Authenticate
      await sequelize.authenticate();
      console.log('Database connected');

      // Sync models
      await sequelize.sync({ alter: true });
      console.log('Models synced');
      return;
    } catch (err: any) {
      retries--;
      const attempt = 6 - retries;
      console.error(`Database connection failed (${attempt}/5 attempts): ${err.message}`);
      if (retries > 0) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      } else {
        console.error('Max retries exceeded');
        throw err;
      }
    }
  }
}

export default sequelize;
