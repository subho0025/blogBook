import {pgTable, uuid, text, timestamp} from "drizzle-orm/pg-core";

export const posts = pgTable("Posts", {
    id: uuid("id").defaultRandom().primaryKey(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", {withTimezone: true}).defaultNow().notNull()
});