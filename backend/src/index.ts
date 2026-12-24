import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import {db} from "./db/index.js";
import { and, desc, eq, sql } from "drizzle-orm";
import { user } from "./db/schema/auth-schema.js";
import { requireAuth } from "./middleware/requireAuth.js";
import {posts} from "./db/schema/posts.js";
import { toNodeHandler } from "better-auth/node";
import {auth} from "./lib/auth.js";
import {z} from "zod";
import { requireJSON, requireOrigin } from "./middleware/validateRequests.js";
import { createPostSchema, postIDSchema, updatePostSchema } from "./validators/posts.js";
import { profilesRouter } from "./routes/profiles.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT;

if(!process.env.CLIENT_URL) throw new Error("CLIENT_URL is required");

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use("/api/profiles", profilesRouter);


app.get("/api/health", (req, res)=>{
    res.status(200).json({
        success: true,
        message: "Server is running successfully"
    });
});



app.get("/api/health/db", async (req, res)=>{
    try{
        await db.execute(sql`SELECT 1`);

        res.status(200).json({
            success: true,
            message: "Database connected successfully"
        });
    }catch(err){
        console.error(err);

        res.status(503).json({
            success: false,
            message: "Database unavailable"
        });
    }
});



app.post("/api/posts", requireAuth, requireOrigin, requireJSON, async (req, res)=>{

  const parsed = createPostSchema.safeParse(req.body);

  if(!parsed.success){
    res.status(400).json({message: parsed.error.issues[0]?.message ?? "Invalid input."});
    return;
  }

  const {content, expectedAuthorId} = parsed.data;

  const author = res.locals.user;
  if(expectedAuthorId !== author.id){
    res.status(409).json({
      code: "ACCOUNT_CHANGED",
      message: "Your active account changed. This post was not published."
    });
    return;
  }

  const result = await db.insert(posts)
                .values({content: content.trim(), author_id: author.id})
                .returning({
                    id: posts.id,
                    content: posts.content,
                    createdAt: posts.createdAt,
                    authorId: posts.author_id
                });

  res.status(201).json( {...result[0], authorName: author.name});
});



app.get("/api/posts", async (req, res) => {
  const result = await db.select({id: posts.id, content: posts.content, createdAt: posts.createdAt, authorName: user.name, authorId: posts.author_id})
                        .from(posts)
                        .leftJoin(user, eq(posts.author_id, user.id))
                        .orderBy(desc(posts.createdAt), desc(posts.id));

  res.json(result);
});



app.get("/api/posts/:id", async(req, res) => {

    const parsed = postIDSchema.safeParse(req.params.id);

    if(!parsed.success){
        res.status(400).json({message: "Invalid post id"});
        return;
    }

    const id = parsed.data;

    const [post] = await db.select({
        id: posts.id,
        content: posts.content,
        createdAt: posts.createdAt,
        authorName: user.name,
        authorId: posts.author_id
    }).from(posts)
    .leftJoin(user, eq(posts.author_id, user.id))
    .where(eq(posts.id, id));

    if(!post){
        res.status(404).json({message: "No post found"});
        return;
    }

    res.json(post);
} );



app.patch("/api/posts/:id", requireAuth, requireOrigin, requireJSON, async (req, res)=>{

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

    const [result] = await db.update(posts).set({
        content: content
    }).where(and(eq(posts.id, id), eq(posts.author_id, author.id)))
    .returning({id: posts.id,
        content: posts.content,
        createdAt: posts.createdAt,
        authorId: posts.author_id});

    if(!result){
        res.status(404).json({message: "Post not found."});
        return;
    }

    return res.status(200).json({...result, authorName: author.name});
});


app.delete("/api/posts/:id", requireAuth, requireOrigin, async (req, res)=>{

    const parsedId = postIDSchema.safeParse(req.params.id);
    if(!parsedId.success){
        res.status(400).json({message: "Invalid post ID."});
        return;
    }

    const id = parsedId.data;
    const author = res.locals.user;

    const [result] = await db.delete(posts).where(
        and(eq(posts.id, id), eq(posts.author_id, author.id)))
        .returning({id: posts.id,});

    if(!result){
        res.status(404).json({message: "Unsuccessful delete"});
        return;
    }

    return res.status(204).send();
});



app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});