import { and, eq, sql } from "drizzle-orm";
import { db } from "../db/index.js";
import { reactions } from "../db/schema/interactions.js";
import { posts } from "../db/schema/posts.js";

type Reaction = typeof reactions.$inferSelect.reaction;

export function reactionFields(viewerId?: string){

    const samePost = eq(reactions.postId, posts.id);

    const countFor = (value: Reaction)=> db.$count(
        reactions,
        and(samePost, eq(reactions.reaction, value))
    );

    return {
        viewerId: sql<string | null>`${viewerId ?? null}::text`,
        likeCount: countFor("like"),
        dislikeCount: countFor("dislike"),

        viewerReaction: viewerId ? sql<Reaction | null>`${db
            .select({reaction: reactions.reaction})
            .from(reactions)
            .where(and(samePost, eq(reactions.userId, viewerId)))
        }` : sql<null>`null`
    };
}