import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (err, req, res, next)=>{

    if(res.headersSent){
        next(err);
        return;
    }

    if(err?.type === "entity.parse.failed"){
        return res.status(400).json({
            code: "INVALID_JSON",
            message: "Invalid JSON payload."
        });
    }

    if(err?.type === "entity.too.large"){
        return res.status(413).json({
            code: "PAYLOAD_TOO_LARGE",
            message: "Request body is too large."
        });
    }

    if(err?.status === 415){
        return res.status(415).json({
            code: "UNSUPPORTED_MEDIA_TYPE",
            message: "Unsupported media type or encoding."
        });
    }

    const status = [err?.status, err?.statusCode].find(
        value => Number.isInteger(value) && value >= 400 && value < 500
    );

    if(status){
        return res.status(status).json({
            code: "REQUEST_ERROR",
            message: "The request could not be processed."
        });
    }

    const location = err instanceof Error
        ? err.stack?.match(/^\s+at .*?([\w.-]+\.[jt]s:\d+:\d+)\)?$/m)?.[1]
        : undefined;

    console.error("Unhandled request error:", {
        method: req.method,
        route: req.route?.path,
        name: err?.name,
        code: err?.code,
        location
    });

    return res.status(500).json({
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong. Please try again later."
    });
};