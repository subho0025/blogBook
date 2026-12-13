import dotenv from "dotenv";
import {drizzle} from "drizzle-orm/node-postgres";
import {Pool} from "pg";

dotenv.config();

if(!process.env.DB_URL){
    throw new Error("DATABASE URL is not configured");
}

const pool = new Pool({
  connectionString: process.env.DB_URL,
  max: 10,
});

export const db = drizzle({client: pool});