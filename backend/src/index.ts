import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import {db} from "./db/index.js";
import {sql} from "drizzle-orm";
import {posts} from "./db/schema/posts.js";
import { toNodeHandler } from "better-auth/node";
import {auth} from "./lib/auth.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT;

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

app.post("/api/posts", async (req, res)=>{
  const {content} = req.body;

  if(typeof content !== "string" || !content.trim()){
    res.status(400).json({message: "Invalid content"});
    return;
  }

  const result = await db.insert(posts).values({content: content.trim()}).returning();

  res.status(201).json(result[0]);
});

app.get("/api/posts", async (req, res) => {
  const result = await db.select().from(posts);

  res.json(result);
});

app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});