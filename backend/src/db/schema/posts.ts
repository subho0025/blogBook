import {pgTable, uuid, text, timestamp} from "drizzle-orm/pg-core";
import {user} from "./auth-schema.js";

export const posts = pgTable("Posts", {
    id: uuid("id").defaultRandom().primaryKey(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", {withTimezone: true}).defaultNow().notNull(),
    author_id: text("author_id").references(()=> user.id, {onDelete: "set null"})
});