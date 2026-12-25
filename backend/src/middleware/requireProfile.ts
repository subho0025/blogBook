import type { RequestHandler } from "express";
import { profiles } from "../db/schema/profiles.js";
import { db } from "../db/index.js";
import { eq } from "drizzle-orm";

export const requireProfile: RequestHandler = async(req, res, next)=>{

    const authenticatedUser = res.locals.user;

    if(!authenticatedUser){
        res.status(401).json({
            code: "UNAUTHENTICATED",
            message: "Authentication required."
        });
        return;
    }

    const [profile] = await db.select({
        userId: profiles.userId,
        username: profiles.username
    })
    .from(profiles)
    .where(eq(profiles.userId, authenticatedUser.id));

    if(!profile){
        res.status(403).json({
            code: "PROFILE_REQUIRED",
            message: "Please create a profile to perform this action."
        });
        return;
    }

    res.locals.profile = profile;

    next();
};
