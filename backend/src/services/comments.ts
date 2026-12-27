import { and, eq, isNull } from "drizzle-orm";
import { db } from "../db/index.js";
import { comments } from "../db/schema/comments.js";
import { posts } from "../db/schema/posts.js";

export function commentFields(){
    return {
        commentCount: db.$count(
            comments,
            and(
                eq(comments.postId, posts.id),
                isNull(comments.deletedAt)
            )
        )
    };
}