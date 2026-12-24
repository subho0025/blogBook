import { pgTable, text, timestamp, primaryKey, check, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profiles } from "./profiles.js";

export const follows = pgTable("Follows", {
    followerId: text("follower_id").notNull().references(()=> profiles.userId, {onDelete: "cascade"}),
    followingId: text("following_id").notNull().references(()=> profiles.userId, {onDelete: "cascade"}),
    createdAt: timestamp("created_at", {withTimezone: true}).defaultNow().notNull()
}, (table)=> [
    primaryKey({columns: [table.followerId, table.followingId]}),
    check("no_self_follow", sql`${table.followerId} <> ${table.followingId}`),
    index("following_idx").on(table.followingId)
]);