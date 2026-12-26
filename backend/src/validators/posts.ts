import {z} from "zod";
import { reactionEnum } from "../db/schema/interactions.js";

export const postIDSchema = z.uuid();

export const createPostSchema = z.object({
    content: z.string().trim().min(1, "Post cannot be empty."),
    expectedAuthorId: z.string().regex(/\S/, "Expected Author ID is required.")
});

export const updatePostSchema = createPostSchema.pick({content: true});

export const reactionSchema = z.object({
    reaction: z.enum(reactionEnum.enumValues, "Reaction must be like or dislike."),
    expectedUserId: z.string().regex(/\S/, "Expected user ID is required.")
});

export const removeReactionSchema = reactionSchema.pick({expectedUserId: true});