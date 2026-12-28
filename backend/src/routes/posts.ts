import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireJSON, requireOrigin } from "../middleware/validateRequests.js";
import { createPostSchema, postIDSchema, reactionSchema, removeReactionSchema, updatePostSchema } from "../validators/posts.js";
import { db } from "../db/index.js";
import { posts } from "../db/schema/posts.js";
import { user } from "../db/schema/auth-schema.js";
import { and, desc, eq, sql } from "drizzle-orm";
import { profiles } from "../db/schema/profiles.js";
import { reactions } from "../db/schema/interactions.js";
import { auth } from "../lib/auth.js";
import { fromNodeHeaders } from "better-auth/node";
import { reactionFields } from "../services/reactions.js";
import { commentFields } from "../services/comments.js";
import { deleteImage, fetchPostImage, uploadImage } from "../services/cloudinary.js";
import { parsePostImage } from "../middleware/uploadImage.js";
import { pipeline } from "node:stream/promises";

export const postsRouter = Router();

const postFields = {
    id: posts.id,
    content: posts.content,
    createdAt: posts.createdAt,
    authorId: posts.author_id,
    hasImage: sql<boolean>`${posts.imagePublicId} IS NOT NULL`
};

const postWithAuthor = {
    ...postFields, 
    authorName: user.name, 
    authorUsername: profiles.username
};

const postReturningFields = {
    ...postFields,
    authorUsername: sql<string | null>`(
        SELECT ${profiles.username}
        FROM ${profiles}
        WHERE ${profiles.userId} = ${posts.author_id}
    )`
};

async function cleanupImage(publicId: string){
    try{
        await deleteImage(publicId);
    }
    catch{
        console.error("Image cleanup failed:", publicId);
    }
}

postsRouter.post("/", requireAuth, requireOrigin, parsePostImage, async(req, res)=>{

    const parsed = createPostSchema.safeParse(req.body);

    if(!parsed.success){
        res.status(400).json({message: parsed.error.issues[0]?.message ?? "Invalid input."});
        return;
    }

    const {content, expectedAuthorId} = parsed.data;
    const author = res.locals.user;

    if(!author){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    if(expectedAuthorId !== author.id){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed. This post was not published."
        });
        return;
    }

    let imagePublicId: string | null = null;

    if(req.file){
        try{
            imagePublicId = await uploadImage(req.file.buffer);
        }
        catch{
            res.status(502).json({
                message: "Image upload failed."
            });
            return;
        }
    }

    let insertSucceeded = false;

    const [post] = await db.transaction(async(tx)=>{
        const rows = await tx.insert(posts)
            .values({
                content: content.trim(),
                author_id: author.id,
                imagePublicId
            })
            .returning({
                ...postReturningFields,
                ...reactionFields(author.id),
                ...commentFields()
            });

        insertSucceeded = true;
        return rows;
    }).catch(async(error)=>{
        if(imagePublicId && !insertSucceeded){
            await cleanupImage(imagePublicId);
        }

        throw error;
    });

    res.status(201).json({...post, authorName: author.name});
});

postsRouter.get("/", async(req, res)=>{

    res.set("Cache-Control", "private, no-store");

    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers)
    });

    const result = await db.select({
        ...postWithAuthor,
        ...reactionFields(session?.user.id),
        ...commentFields()
    }).from(posts)
    .leftJoin(user, eq(posts.author_id, user.id))
    .leftJoin(profiles, eq(posts.author_id, profiles.userId))
    .orderBy(desc(posts.createdAt), desc(posts.id));

    res.json(result);
});

postsRouter.get("/:id", async(req, res)=>{

    res.set("Cache-Control", "private, no-store");

    const parsed = postIDSchema.safeParse(req.params.id);

    if(!parsed.success){
        res.status(400).json({message: "Invalid post id"});
        return;
    }

    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers)
    });

    const [post] = await db.select({
        ...postWithAuthor,
        ...reactionFields(session?.user.id),
        ...commentFields()
    }).from(posts)
    .leftJoin(user, eq(posts.author_id, user.id))
    .leftJoin(profiles, eq(posts.author_id, profiles.userId))
    .where(eq(posts.id, parsed.data));

    if(!post){
        res.status(404).json({message: "No post found"});
        return;
    }

    res.json(post);
});

postsRouter.get("/:id/image", async(req, res)=>{

    res.set("Cache-Control", "no-store");

    const parsed = postIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid post ID."});
        return;
    }

    const [post] = await db.select({
        imagePublicId: posts.imagePublicId
    }).from(posts).where(eq(posts.id, parsed.data));

    if(!post?.imagePublicId){
        res.sendStatus(404);
        return;
    }

    try{
        const image = await fetchPostImage(post.imagePublicId);

        const type = image.headers.get("content-type")
            ?.split(";")[0]?.trim().toLowerCase();

        if(image.status !== 200 || !image.body || !type ||
            !["image/jpg", "image/jpeg", "image/png", "image/webp"].includes(type)){
            await image.body?.cancel();
            res.sendStatus(image.status === 404 ? 404 : 502);
            return;
        }

        res.set({
            "Content-Type": type,
            "X-Content-Type-Options": "nosniff",
            "Cross-Origin-Resource-Policy": "same-site"
        });

        await pipeline(image.body, res);
    }
    catch{
        if(res.destroyed) return;
        if(res.headersSent){
            res.destroy();
            return;
        }
        res.sendStatus(502);
    }
});

postsRouter.patch("/:id", requireAuth, requireOrigin, requireJSON, async (req, res)=>{

    const parsedId = postIDSchema.safeParse(req.params.id);
    const parsedBody = updatePostSchema.safeParse(req.body);

    if(!parsedId.success){
        res.status(400).json({message: "Invalid post ID."});
        return;
    }

    if(!parsedBody.success){
        res.status(400).json({
            message: parsedBody.error.issues[0]?.message ?? "Invalid input."
        });
        return;
    }

    const id = parsedId.data;
    const {content} = parsedBody.data;
    const author = res.locals.user;

    if(!author){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    const [result] = await db.update(posts)
        .set({content})
        .where(and(eq(posts.id, id), eq(posts.author_id, author.id)))
        .returning({
            ...postReturningFields,
            ...reactionFields(author.id),
            ...commentFields()
        });

    if(!result){
        res.status(404).json({message: "Post not found."});
        return;
    }

    return res.status(200).json({...result, authorName: author.name});
});

postsRouter.delete("/:id", requireAuth, requireOrigin, async (req, res)=>{

    const parsedId = postIDSchema.safeParse(req.params.id);
    if(!parsedId.success){
        res.status(400).json({message: "Invalid post ID."});
        return;
    }

    const id = parsedId.data;
    const author = res.locals.user;

    if(!author){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    const [result] = await db.delete(posts)
        .where(and(eq(posts.id, id), eq(posts.author_id, author.id)))
        .returning({
            id: posts.id,
            imagePublicId: posts.imagePublicId
        });

    if(!result){
        res.status(404).json({message: "Unsuccessful delete"});
        return;
    }

    if(result.imagePublicId){
        await cleanupImage(result.imagePublicId);
    }

    return res.status(204).send();
});


postsRouter.put("/:id/reaction", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const parsed = postIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid post ID."});
        return;
    }

    const postId = parsed.data;

    const parsedBody = reactionSchema.safeParse(req.body);
    if(!parsedBody.success){
        res.status(400).json({
            message: parsedBody.error.issues[0]?.message ?? "Invalid input."
        });
        return;
    }

    const reaction = parsedBody.data.reaction;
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

    const [result] = await db.insert(reactions).select(
            db.select({
                userId: sql<string>`${currentUser.id}`.as("user_id"),
                postId: posts.id,
                reaction: sql<typeof reaction>`${reaction}::"reaction"`.as("reaction"),
                createdAt: sql<Date>`now()`.as("created_at")
            })
            .from(posts)
            .where(eq(posts.id, postId))
            .for("key share")
        )
        .onConflictDoUpdate({
            target: [reactions.userId, reactions.postId],
            set: {reaction}
        }).returning();

    if(!result){
        res.status(404).json({message: "Post not found."});
        return;
    }

    res.status(200).json(result);
});

postsRouter.delete("/:id/reaction", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const parsed = postIDSchema.safeParse(req.params.id);
    if(!parsed.success){
        res.status(400).json({message: "Invalid post ID."});
        return;
    }

    const postId = parsed.data;

    const parsedBody = removeReactionSchema.safeParse(req.body);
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

    await db.delete(reactions)
        .where(and(
            eq(reactions.userId, currentUser.id),
            eq(reactions.postId, postId)
        ));

    res.status(204).send();
});