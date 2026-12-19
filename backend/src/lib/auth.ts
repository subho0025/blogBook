import dotenv from "dotenv";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import {db} from "../db/index.js";
import * as schema from "../db/schema/auth-schema.js";

dotenv.config();

export const auth  = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema
    }),
    emailAndPassword: {
        enabled: true
    },
    trustedOrigins: [
        process.env.CLIENT_URL!
    ]
})