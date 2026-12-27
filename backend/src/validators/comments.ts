import { z } from "zod";

export const commentIDSchema = z.uuid();

export const createCommentSchema = z.object({
    content: z.string().trim().min(1, "Comment must not be empty").max(2000, "Comment is too long"),
    parentId: commentIDSchema.nullish(),
    expectedUserId: z.string().regex(/\S/, "Expected user ID is required.")
});

export const updateCommentSchema = createCommentSchema.pick({
    content: true,
    expectedUserId: true
});

export const deleteCommentSchema = createCommentSchema.pick({
    expectedUserId: true
});

export const getCommentsSchema = z.object({
    parentId: commentIDSchema.optional()
});