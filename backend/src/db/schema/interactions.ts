import { index, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth-schema.js";
import { posts } from "./posts.js";

export const reactionEnum = pgEnum("reaction", ["like", "dislike"]);

export const reactions = pgTable("Reactions", {
    userId: text("user_id").references(()=>user.id, {onDelete: "cascade"}),
    postId: uuid("post_id").references(()=>posts.id, {onDelete: "cascade"}),
    reaction: reactionEnum("reaction").notNull(),
    createdAt: timestamp("created_at", {withTimezone: true}).defaultNow().notNull()
}, (table)=>[
    primaryKey({columns: [table.userId, table.postId]}),
    index("post_reaction_idx").on(table.postId, table.reaction)
]);