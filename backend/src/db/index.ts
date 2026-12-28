import { env } from "../lib/env.js";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

if(!process.env.DB_URL){
    throw new Error("DB_URL is required.");
}

const pool = new Pool({
    connectionString: env.DB_URL,
    max: 10,
    connectionTimeoutMillis: 5000
});

pool.on("error", (err)=>{
    console.error("Idle PostgreSQL connection failed:", {
        name: err.name,
        code: "code" in err ? err.code : undefined
    });
});

export const db = drizzle({client: pool});