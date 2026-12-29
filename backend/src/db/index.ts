import { env } from "../lib/env.js";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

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