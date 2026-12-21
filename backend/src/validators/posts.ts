import {z} from "zod";

export const postIDSchema = z.uuid();

export const createPostSchema = z.object({
    content: z.string().trim().min(1, "Post cannot be empty."),
    expectedAuthorId: z.string().regex(/\S/, "Expected Author ID is required.")
});

export const updatePostSchema = createPostSchema.pick({content: true});