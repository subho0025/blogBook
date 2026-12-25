import {z} from "zod";

export const usernameSchema = z.string().trim()
    .min(1, "Username is required.")
    .max(30, "Username cannot exceed 30 characters.")
    .regex(/^[a-z0-9_]+(?:\.[a-z0-9_]+)*$/,
        "Only lowercase letters, numbers, underscores and non-consecutive interior periods are allowed."
    );
    
export const bioSchema = z.string().trim().max(160, "Bio cannot exceed 160 characters.");

export const createProfileSchema = z.strictObject({
    username: usernameSchema,
    bio: bioSchema.optional(),
    expectedUserId: z.string().regex(/\S/, "Expected User ID is required.")
});

export const updateProfileSchema = z.strictObject({
    bio: bioSchema,
    expectedUserId: z.string().regex(/\S/, "Expected User ID is required.")
});

export const followSchema = z.strictObject({
    expectedUserId: z.string().regex(/\S/, "Expected User ID is required.")
});