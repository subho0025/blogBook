import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireJSON, requireOrigin } from "../middleware/validateRequests.js";
import { createProfileSchema, updateProfileSchema, usernameSchema } from "../validators/profiles.js";
import { profiles } from "../db/schema/profiles.js";
import { db } from "../db/index.js";
import { desc, eq } from "drizzle-orm";
import { user } from "../db/schema/auth-schema.js";
import { posts } from "../db/schema/posts.js";

export const profilesRouter = Router();

const profileFields = {
    userId: profiles.userId,
    username: profiles.username,
    name: user.name,
    image: user.image,
    bio: profiles.bio,
    createdAt: user.createdAt
};



profilesRouter.post("/", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const parsed = createProfileSchema.safeParse(req.body);
    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid input."
        });
        return;
    }

    const {username, bio} = parsed.data;
    const authenticatedUser = res.locals.user;

    if(!authenticatedUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    const [profile] = await db.insert(profiles).values({
        userId: authenticatedUser.id,
        username,
        bio
    }).onConflictDoNothing().returning();

    if(!profile){
        const [existingProfile] = await db.select({userId: profiles.userId})
            .from(profiles).where(
                eq(profiles.userId, authenticatedUser.id)
            );

        if(existingProfile){
            res.status(409).json({
                code: "PROFILE_ALREADY_EXISTS",
                message: "You already have a profile."
            });
            return;
        }

        res.status(409).json({
            code: "USERNAME_TAKEN",
            message: "Sorry, this username is taken."
        });
        return;
    }

    res.status(201).json(profile);
});



profilesRouter.get("/@me", requireAuth, async(req, res)=>{

    const authenticatedUser = res.locals.user;

    if(!authenticatedUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    const [profile] = await db.select({
        ...profileFields,
        email: user.email,
        emailVerified: user.emailVerified
    }).from(profiles)
    .innerJoin(user, eq(profiles.userId, user.id))
    .where(eq(profiles.userId, authenticatedUser.id));

    if(!profile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "You haven't created a profile yet."
        });
        return;
    }

    return res.status(200).json(profile);
});



profilesRouter.patch("/@me", requireAuth, requireOrigin, requireJSON, async(req, res)=>{

    const authenticatedUser = res.locals.user;

    if(!authenticatedUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    const parsed = updateProfileSchema.safeParse(req.body);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid request."
        });
        return;
    }

    const [profile] = await db.update(profiles)
        .set({
            bio: parsed.data.bio
        }).where(eq(profiles.userId, authenticatedUser.id))
        .returning();

    if(!profile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "You haven't created a profile yet."
        });
        return;
    }

    return res.status(200).json(profile);
});



profilesRouter.get("/:username", async(req, res)=>{

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }
    
    const username = parsed.data;

    const [profile] = await db.select(profileFields)
                        .from(profiles)
                        .innerJoin(user, eq(profiles.userId, user.id))
                        .where(eq(profiles.username, username));

    if(!profile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist"
        });
        return;
    }

    return res.status(200).json(profile);
});



profilesRouter.get("/:username/posts", async(req, res)=>{

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }

    const username = parsed.data;

    const results = await db.select({
        post: {
            id: posts.id,
            content: posts.content,
            createdAt: posts.createdAt,
            authorId: posts.author_id
        },
        authorName: user.name
    }).from(profiles)
    .innerJoin(user, eq(profiles.userId, user.id))
    .leftJoin(posts, eq(profiles.userId, posts.author_id))
    .where(eq(profiles.username, username))
    .orderBy(desc(posts.createdAt), desc(posts.id));

    if(results.length===0){
       res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist"
        });
        return; 
    }

    const userPosts = results.flatMap(({post, authorName})=>
        post ? [{...post, authorName}] : []
    );

    return res.status(200).json(userPosts);
});