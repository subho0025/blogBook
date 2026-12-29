import type { Request, RequestHandler } from "express";
import { securityClients } from "../lib/arcjet.js";

function getPolicy(req: Request): keyof typeof securityClients{

    const path = req.path.replace(/\/+$/, "");
    
    if(req.method==='GET' || req.method==='HEAD'){
        return "read";
    }else if(req.method==='POST' && (path==='/auth/sign-in/email' || path==='/auth/sign-up/email')){
        return "auth";
    }else if(req.is("multipart/form-data")){
        return "upload";
    }else{
        return "write";
    }
}

export const security: RequestHandler = async(req, res, next)=>{

    const path = req.path.replace(/\/+$/, "");

    const policy = getPolicy(req);

    const client = securityClients[policy];

    let decision;

    try{
        decision = await client.protect(req, {policy});
    }catch{
        decision = null;
    }

    if(!decision || decision.isErrored()){
        console.error("Arcjet unavailable", policy, decision?.id);
        
        if(policy==="read" || (req.method==="POST" && path==="/auth/sign-out")){
            next();
            return;
        }else{
            return res.status(503).json({
                code: "SECURITY_UNAVAILABLE",
                message: "Service temporarily unavailable. Please try again shortly."
            });
        }
    }

    if(decision.isDenied()){
        if(decision.reason.isBot()){
            return res.status(403).json({
                code: "BOT_NOT_ALLOWED",
                message: "Automated requests are not allowed."
            });
        }else if(decision.reason.isRateLimit()){
            res.set("Retry-After", String(decision.reason.reset));
            return res.status(429).json({
                code: "RATE_LIMITED",
                message: "Too many requests. Please try again later."
            });
        }else{
            return res.status(403).json({
                code: "SECURITY_BLOCKED",
                message: "Request blocked by security policy."
            });
        }
    }

    if(decision.conclusion === "ALLOW"){
        next();
        return;
    }
    
    return res.status(403).json({
        code: "CHALLENGE",
        message: "Additional verification required."
    });
};