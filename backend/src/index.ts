import express from "express";
import cors from "cors";
import { env } from "./lib/env.js";

import { db } from "./db/index.js";
import { sql } from "drizzle-orm";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./lib/auth.js";
import { profilesRouter } from "./routes/profiles.js";
import { postsRouter } from "./routes/posts.js";
import { commentsRouter } from "./routes/comments.js";
import { security } from "./middleware/security.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const PORT = env.PORT;

app.use(cors({
    origin: env.CLIENT_URL,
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

app.use("/api", (req, res)=>{
    res.status(404).json({
        code: "ROUTE_NOT_FOUND",
        message: "The requested API endpoint does not exist."
    });
});

app.use(errorHandler);

app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});