import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

//  safety check
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL missing in .env file");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

//  connection logs
pool.on('connect', () => {
  console.log("Database connected ");
});

pool.on('error', (err) => {
  console.error("Database error ", err);
});