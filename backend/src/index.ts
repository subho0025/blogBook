import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import {db} from "./db/index.js";
import { desc, eq, sql } from "drizzle-orm";
import { user } from "./db/schema/auth-schema.js";
import { requireAuth } from "./middleware/requireAuth.js";
import {posts} from "./db/schema/posts.js";
import { toNodeHandler } from "better-auth/node";
import {auth} from "./lib/auth.js";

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

app.post("/api/posts", requireAuth, async (req, res)=>{

  if(req.get("origin") !== process.env.CLIENT_URL){
    res.status(403).json({ message: "Invalid origin." });
    return;
  }
  if(!req.is("application/json")){
    res.status(415).json({ message: "Send JSON. "});
    return;
  }

  const content: unknown = req.body?.content;
  const expectedAuthorId: unknown = req.body?.expectedAuthorId;

  if(typeof content !== "string" || !content.trim()){
    res.status(400).json({message: "Invalid content"});
    return;
  }

  if(typeof expectedAuthorId !== "string" || !expectedAuthorId.trim()){
    res.status(400).json({message: "Expected author ID is required."});
    return;
  }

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
                .returning({id: posts.id, content: posts.content, createdAt: posts.createdAt});

  res.status(201).json( {...result[0], authorName: author.name});
});

app.get("/api/posts", async (req, res) => {
  const result = await db.select({id: posts.id, content: posts.content, createdAt: posts.createdAt, authorName: user.name})
                        .from(posts)
                        .leftJoin(user, eq(posts.author_id, user.id))
                        .orderBy(desc(posts.createdAt), desc(posts.id));

  res.json(result);
});

app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});