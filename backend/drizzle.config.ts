import dotenv from"dotenv";
import { defineConfig } from "drizzle-kit";

dotenv.config();

export default defineConfig({
  schema: ["./src/db/schema/posts.ts",
    "./src/db/schema/auth-schema.ts",
    "./src/db/schema/profiles.ts",
    "./src/db/schema/follows.ts",
    "./src/db/schema/interactions.ts",
    "./src/db/schema/comments.ts"
  ],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DB_URL!,
  },
});