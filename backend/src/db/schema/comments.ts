import {pgTable, uuid, text, timestamp, index, integer, unique, check, foreignKey} from "drizzle-orm/pg-core";
import { posts } from "./posts.js";
import { user } from "./auth-schema.js";
import { sql } from "drizzle-orm";

export const comments = pgTable("Comments", {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id").notNull().references(()=>posts.id, {onDelete: "cascade"}),
    authorId: text("author_id").references(()=>user.id, {onDelete: "set null"}),
    parentId: uuid("parent_id"),
    replyCount: integer("reply_count").default(0).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", {withTimezone: true}).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", {withTimezone: true}).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", {withTimezone: true})

}, (table)=>[
    unique("comments_post_id_unique").on(table.postId, table.id),
    foreignKey({
        columns: [table.postId, table.parentId],
        foreignColumns: [table.postId, table.id]
    }),
    index("comments_post_parent_idx").on(table.postId, table.parentId, table.createdAt),
    index("comments_author_idx").on(table.authorId),
    check("comments_reply_count_non_negative",sql`${table.replyCount} >= 0`),
]);