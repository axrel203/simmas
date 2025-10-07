import "dotenv/config";
import { Pool } from 'pg';

const pool = new Pool({
  user: String(process.env.POSTGRES_USER),
  host: String(process.env.POSTGRES_HOST),
  database: String(process.env.POSTGRES_DB),
  password: String(process.env.POSTGRES_PASSWORD),
  port: Number(process.env.POSTGRES_PORT) || 5433,
});

export default pool;
console.log("RAW ENV USER:", process.env.POSTGRES_USER);
