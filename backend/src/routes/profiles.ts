import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireJSON, requireOrigin } from "../middleware/validateRequests.js";
import { createProfileSchema, followSchema, updateProfileSchema, usernameSchema } from "../validators/profiles.js";
import { profiles } from "../db/schema/profiles.js";
import { db } from "../db/index.js";
import { and, desc, eq, exists, sql } from "drizzle-orm";
import { user } from "../db/schema/auth-schema.js";
import { posts } from "../db/schema/posts.js";
import { follows } from "../db/schema/follows.js";
import { requireProfile } from "../middleware/requireProfile.js";
import { alias } from "drizzle-orm/pg-core";
import { auth } from "../lib/auth.js";
import { fromNodeHeaders } from "better-auth/node";
import { reactionFields } from "../services/reactions.js";
import { commentFields } from "../services/comments.js";

export const profilesRouter = Router();

const profileFields = {
    userId: profiles.userId,
    username: profiles.username,
    name: user.name,
    image: user.image,
    bio: profiles.bio,
    createdAt: user.createdAt
};

const profileCounts = {
    followerCount: db.$count(follows, eq(follows.followingId, profiles.userId)),
    followingCount: db.$count(follows, eq(follows.followerId, profiles.userId)),
    postCount: db.$count(posts, eq(posts.author_id, profiles.userId))
};

const target = alias(profiles, "target_profile");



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

    if(parsed.data.expectedUserId !== authenticatedUser.id){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed. Please try again."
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

    res.set("Cache-Control", "private, no-store");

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
        ...profileCounts,
        isFollowing: sql<boolean>`false`,
        email: user.email,
        emailVerified: user.emailVerified
    }).from(profiles)
    .innerJoin(user, eq(profiles.userId, user.id))
    .where(eq(profiles.userId, authenticatedUser.id));

    if(!profile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            userId: authenticatedUser.id,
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

    if(parsed.data.expectedUserId !== authenticatedUser.id){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed. Please try again."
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

    res.set("Cache-Control", "private, no-store");

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }
    
    const username = parsed.data;

    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers)
    });

    const isFollowing = session ? exists(
        db.select({id: follows.followingId})
        .from(follows)
        .where(
            and(
                eq(follows.followingId, profiles.userId),
                eq(follows.followerId, session.user.id)
            )
        )
    ) : sql<boolean> `false`;

    const [profile] = await db.select({
        ...profileFields,
        ...profileCounts,
        isFollowing
    }).from(profiles)
    .innerJoin(user, eq(profiles.userId, user.id))
    .where(eq(profiles.username, username));

    if(!profile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist"
        });
        return;
    }

    return res.status(200).json({...profile, viewerId: session?.user.id ?? null});
});



profilesRouter.get("/:username/posts", async(req, res)=>{

    res.set("Cache-Control", "private, no-store");

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }

    const username = parsed.data;

    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers)
    });

    const results = await db.select({
        post: {
            id: posts.id,
            content: posts.content,
            createdAt: posts.createdAt,
            authorId: posts.author_id,
            hasImage: sql<boolean>`${posts.imagePublicId} IS NOT NULL`,
            ...reactionFields(session?.user.id),
            ...commentFields()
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
        post ? [{...post, authorName, authorUsername: username}] : []
    );

    return res.status(200).json(userPosts);
});



profilesRouter.put("/:username/follow", requireAuth, requireOrigin, requireJSON, requireProfile, async(req, res)=>{

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }

    const authenticatedProfile = res.locals.profile;

    if(!authenticatedProfile){
        res.status(403).json({
            code: "PROFILE_REQUIRED",
            message: "Please create a profile to perform this action."
        });
        return;
    }

    const body = followSchema.safeParse(req.body);

    if(!body.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: body.error.issues[0]?.message ?? "Invalid request."
        });
        return;
    }

    if(body.data.expectedUserId !== authenticatedProfile.userId){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed. Please try again."
        });
        return;
    }

    const [targetProfile] = await db.select({userId: profiles.userId})
                                    .from(profiles)
                                    .where(eq(profiles.username, parsed.data));

    if(!targetProfile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist"
        });
        return;
    }

    if(targetProfile.userId===authenticatedProfile.userId){
        res.status(400).json({
            code: "SELF_FOLLOW_NOT_ALLOWED",
            message: "You cannot follow yourself."
        });
        return;
    }

    await db.insert(follows).values({
        followerId: authenticatedProfile.userId,
        followingId: targetProfile.userId
    }).onConflictDoNothing();

    return res.status(204).send();
});



profilesRouter.delete("/:username/follow", requireAuth, requireOrigin, requireJSON, requireProfile, async(req, res)=>{

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }

    const authenticatedProfile = res.locals.profile;

    if(!authenticatedProfile){
        res.status(403).json({
            code: "PROFILE_REQUIRED",
            message: "Please create a profile to perform this action."
        });
        return;
    }

    const body = followSchema.safeParse(req.body);

    if(!body.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: body.error.issues[0]?.message ?? "Invalid request."
        });
        return;
    }

    if(body.data.expectedUserId !== authenticatedProfile.userId){
        res.status(409).json({
            code: "ACCOUNT_CHANGED",
            message: "Your active account changed. Please try again."
        });
        return;
    }

    const [targetProfile] = await db.select({userId: profiles.userId})
                                    .from(profiles)
                                    .where(eq(profiles.username, parsed.data));

    if(!targetProfile){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist"
        });
        return;
    }

    if(targetProfile.userId===authenticatedProfile.userId){
        res.status(400).json({
            code: "SELF_UNFOLLOW_NOT_ALLOWED",
            message: "You cannot unfollow yourself."
        });
        return;
    }

    await db.delete(follows).where(
        and(
            eq(follows.followerId, authenticatedProfile.userId),
            eq(follows.followingId, targetProfile.userId)
        )
    );

    return res.status(204).send();
});



profilesRouter.get("/:username/followers", async(req, res)=>{

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code:"VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }

    const result = await db.select(profileFields)
        .from(target)
        .leftJoin(follows, eq(target.userId, follows.followingId))
        .leftJoin(profiles, eq(follows.followerId, profiles.userId))
        .leftJoin(user, eq(profiles.userId, user.id))
        .where(eq(target.username, parsed.data))
        .orderBy(user.name, profiles.username);

    if(result.length === 0){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist."
        });
        return;
    }

    const followers = result.filter(profile=> profile.userId != null);

    return res.status(200).json(followers);
});



profilesRouter.get("/:username/following", async(req, res)=>{

    const parsed = usernameSchema.safeParse(req.params.username);

    if(!parsed.success){
        res.status(400).json({
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid username."
        });
        return;
    }

    const results = await db.select(profileFields)
        .from(target)
        .leftJoin(follows, eq(target.userId, follows.followerId))
        .leftJoin(profiles, eq(follows.followingId, profiles.userId))
        .leftJoin(user, eq(profiles.userId, user.id))
        .where(eq(target.username, parsed.data))
        .orderBy(user.name, profiles.username);

    if(results.length===0){
        res.status(404).json({
            code: "PROFILE_NOT_FOUND",
            message: "The profile does not exist."
        });
        return;
    }

    const following = results.filter(profile=> profile.userId !== null);

    return res.status(200).json(following);
});