import { RequestHandler } from "express";
import {auth} from "../lib/auth.js";
import { fromNodeHeaders } from "better-auth/node";

export const requireAuth: RequestHandler = async (req, res, next)=>{
    const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers)
    });

    if(!session){
        res.status(401).json({message: "You need to sign in first"});
        return;
    }

    res.locals.user = session.user;
    next();
};