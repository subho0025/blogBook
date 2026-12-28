import multer from "multer";
import type { RequestHandler } from "express";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 2
    }
});

export const parsePostImage: RequestHandler = (req, res, next)=>{

    if(req.is("application/json")){
        next();
        return;
    }

    if(!req.is("multipart/form-data")){
        res.status(415).json({
            message: "Expected JSON or multipart form data."
        });
        return;
    }

    upload.single("image")(req, res, (error)=>{
        if(error instanceof multer.MulterError){
            if(error.code === "LIMIT_FILE_SIZE"){
                res.status(413).json({
                    message: "Image cannot exceed 5 MB."
                });
                return;
            }

            res.status(400).json({
                message: "Invalid image upload."
            });
            return;
        }

        if(error){
            next(error);
            return;
        }

        if(req.file && !["image/jpg", "image/jpeg", "image/png", "image/webp"]
            .includes(req.file.mimetype)){
            res.status(415).json({
                message: "Only JPG, JPEG, PNG and WebP images are allowed."
            });
            return;
        }

        next();
    });
};