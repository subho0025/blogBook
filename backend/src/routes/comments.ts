import { Router } from "express";
import { db } from "../db/index.js";
import { comments } from "../db/schema/comments.js";
import { posts } from "../db/schema/posts.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireJSON, requireOrigin } from "../middleware/validateRequests.js";
import { commentIDSchema, createCommentSchema, deleteCommentSchema, getCommentsSchema, updateCommentSchema } from "../validators/comments.js";
import { postIDSchema } from "../validators/posts.js";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { user } from "../db/schema/auth-schema.js";
import { profiles } from "../db/schema/profiles.js";

export const commentsRouter = Router();

const commentWithAuthor = {
    id: comments.id,
    postId: comments.postId,
    parentId: comments.parentId,
    content: comments.content,
    createdAt: comments.createdAt,
    updatedAt: comments.updatedAt,
    deletedAt: comments.deletedAt,
    replyCount: comments.replyCount,
    authorId: comments.authorId,
    authorName: user.name,
    authorUsername: profiles.username
};

commentsRouter.post("/posts/:id/comments", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const parsed = postIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid post id"});
        return;
    }

    const parsedBody = createCommentSchema.safeParse(req.body);
    if(!parsedBody.success){
        res.status(400).json({
            message: parsedBody.error.issues[0]?.message ?? "Invalid input."
        });
        return;
    }

    const expectedUserId = parsedBody.data.expectedUserId;
    const currentUser = res.locals.user;

    if(!currentUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    if(expectedUserId !== currentUser.id){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed."
        });
        return;
    }

    const parentId = parsedBody.data.parentId;
    const content = parsedBody.data.content;

    const result = await db.transaction(async(tx)=>{

        const [post] = await tx.select({id: posts.id})
            .from(posts)
            .where(eq(posts.id, parsed.data))
            .for("key share");
        if(!post){
            return {
                status: 404 as const,
                message: "Post not found."
            };
        }

        if(parentId){
            const [parent] = await tx.update(comments)
                .set({
                    replyCount: sql`${comments.replyCount} + 1`,
                })
                .where(and(
                    eq(comments.id, parentId),
                    eq(comments.postId, parsed.data),
                    isNull(comments.deletedAt)
                ))
                .returning({id: comments.id});
            if(!parent){
                return {
                    status: 404 as const,
                    message: "Parent comment not found."
                };
            }
        }

        const [comment] = await tx.insert(comments)
            .values({
                postId: parsed.data,
                authorId: currentUser.id,
                parentId: parentId ?? null,
                content
            })
            .returning({id: comments.id});

        if(!comment){
            throw new Error("Failed to create comment.");
        }

        const [createdComment] = await tx.select(commentWithAuthor)
            .from(comments)
            .leftJoin(user, eq(comments.authorId, user.id))
            .leftJoin(profiles, eq(comments.authorId, profiles.userId))
            .where(eq(comments.id, comment.id));

        if(!createdComment){
            throw new Error("Failed to retrieve created comment.");
        }

        return {
            status: 201 as const,
            comment: createdComment
        };
    });

    if(result.status === 404){
        res.status(404).json({message: result.message});
        return;
    }

    res.status(201).json(result.comment);
});


commentsRouter.get("/posts/:id/comments", async(req, res)=>{

    const parsed = postIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid post id"});
        return;
    }

    const parsedQuery = getCommentsSchema.safeParse(req.query);

    if(!parsedQuery.success){
        res.status(400).json({
            message: parsedQuery.error.issues[0]?.message ?? "Invalid query."
        });
        return;
    }

    const parentId = parsedQuery.data.parentId;

    const parentCondition = parentId
        ? eq(comments.parentId, parentId)
        : isNull(comments.parentId);

    const result = await db.select(commentWithAuthor)
        .from(comments)
        .leftJoin(user, eq(comments.authorId, user.id))
        .leftJoin(profiles, eq(comments.authorId, profiles.userId))
        .where(and(
            eq(comments.postId, parsed.data),
            parentCondition
        )).orderBy(
            parentId ? asc(comments.createdAt) : desc(comments.createdAt),
            parentId ? asc(comments.id) : desc(comments.id)
        );

    const rows = result.map(comment =>
        comment.deletedAt
            ? {
                ...comment,
                content: "[deleted]",
                authorId: null,
                authorName: null,
                authorUsername: null
            }
            : comment
    );

    res.status(200).json(rows);
});


commentsRouter.patch("/comments/:id", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const parsed = commentIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid comment id"});
        return;
    }

    const parsedBody = updateCommentSchema.safeParse(req.body);
    if(!parsedBody.success){
        res.status(400).json({
            message: parsedBody.error.issues[0]?.message ?? "Invalid input."
        });
        return;
    }

    const expectedUserId = parsedBody.data.expectedUserId;
    const currentUser = res.locals.user;

    if(!currentUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    if(expectedUserId !== currentUser.id){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed."
        });
        return;
    }

    const content = parsedBody.data.content;

    const result = await db.transaction(async(tx)=>{

        const [updated] = await tx.update(comments)
            .set({
                content: content,
                updatedAt: new Date()
            })
            .where(and(
                eq(comments.id, parsed.data),
                eq(comments.authorId, currentUser.id),
                isNull(comments.deletedAt)
            ))
            .returning({id: comments.id});

        if(!updated){
            return null;
        }

        const [updatedComment] = await tx.select(commentWithAuthor)
            .from(comments)
            .leftJoin(user, eq(comments.authorId, user.id))
            .leftJoin(profiles, eq(comments.authorId, profiles.userId))
            .where(eq(comments.id, updated.id));

        if(!updatedComment){
            throw new Error("Failed to retrieve updated comment.");
        }

        return updatedComment;
    });

    if(!result){
        res.status(404).json({message: "Comment not found."});
        return;
    }

    res.status(200).json(result);
});


commentsRouter.delete("/comments/:id", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const parsed = commentIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid comment id"});
        return;
    }

    const parsedBody = deleteCommentSchema.safeParse(req.body);
    if(!parsedBody.success){
        res.status(400).json({
            message: parsedBody.error.issues[0]?.message ?? "Invalid input."
        });
        return;
    }

    const expectedUserId = parsedBody.data.expectedUserId;
    const currentUser = res.locals.user;

    if(!currentUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    if(expectedUserId !== currentUser.id){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed."
        });
        return;
    }

    const [deleted] = await db.update(comments)
        .set({
            deletedAt: new Date(),
            content: "[deleted]"
        })
        .where(and(
            eq(comments.id, parsed.data),
            eq(comments.authorId, currentUser.id),
            isNull(comments.deletedAt)
        ))
        .returning({id: comments.id});

    if(!deleted){
        res.status(404).json({message: "Comment not found."});
        return;
    }

    res.status(204).send();
});