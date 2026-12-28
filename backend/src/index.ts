import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { db } from "./db/index.js";
import { sql } from "drizzle-orm";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { profilesRouter } from "./routes/profiles.js";
import { postsRouter } from "./routes/posts.js";
import { commentsRouter } from "./routes/comments.js";
import { security } from "./middleware/security.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT;

if(!process.env.CLIENT_URL) throw new Error("CLIENT_URL is required");

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.get("/api/health", (req, res)=>{
    res.status(200).json({
        success: true,
        message: "Server is running successfully"
    });
});

app.use("/api", security);

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

app.use("/api/profiles", profilesRouter);
app.use("/api/posts", postsRouter);
app.use("/api", commentsRouter);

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

app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});