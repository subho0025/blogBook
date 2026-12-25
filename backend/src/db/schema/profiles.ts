import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth-schema.js";

export const profiles = pgTable("Profiles", {
    userId: text("user_id").primaryKey().references(()=> user.id, {onDelete: "cascade"}),
    username: text("username").unique().notNull(),
    bio: text("bio"),
    updatedAt: timestamp("updated_at", {withTimezone: true}).defaultNow().notNull().$onUpdate(()=> new Date())
});