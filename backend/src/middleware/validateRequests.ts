import { RequestHandler } from "express";
import { env } from "../lib/env.js";

export const requireOrigin : RequestHandler = (req, res, next) => {

    if(req.get("origin") !== env.CLIENT_URL){
        res.status(403).json({ message: "Invalid origin." });
        return;
    }

    next();
}

export const requireJSON : RequestHandler = (req, res, next) => {

    if(!req.is("application/json")){
        res.status(415).json({ message: "Send JSON. "});
        return;
    }

    next();
}