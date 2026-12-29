import "dotenv/config";
import { z } from "zod";

const httpUrl = z.url({protocol: /^https?$/});

const envSchema = z.object({
    PORT: z.coerce.number().int().min(1).max(65535),

    CLIENT_URL: httpUrl.pipe(z.string().refine(
        value => new URL(value).origin === value
    )),

    DB_URL: z.url({protocol: /^postgres(ql)?$/}),

    BETTER_AUTH_URL: httpUrl,

    BETTER_AUTH_SECRET: z.string().min(32).regex(/\S/),

    CLOUDINARY_URL: z.url({protocol: /^cloudinary$/}).pipe(
        z.string().refine(value=>{
            const url = new URL(value);
            return !!(url.username && url.password && url.hostname);
        })
    ),

    ARCJET_KEY: z.string().trim().min(1),

    ARCJET_ENV: z.enum(["development", "production"]).optional()
});

const result = envSchema.safeParse(process.env);

if(!result.success){
    const keys = result.error.issues.map(issue=>issue.path[0]);

    throw new Error(
        "Missing or invalid environment variables: " +
        [...new Set(keys)].join(", ")
    );
}

export const env = result.data;