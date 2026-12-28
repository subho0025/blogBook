import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";

if(!process.env.CLOUDINARY_URL){
    throw new Error("CLOUDINARY_URL is required.");
}

export function uploadImage(buffer: Buffer): Promise<string>{
    return new Promise((resolve, reject)=>{
        const stream = cloudinary.uploader.upload_stream({
            folder: "blogbook/posts",
            resource_type: "image",
            type: "authenticated",
            allowed_formats: ["jpg", "jpeg", "png", "webp"]
        }, (error, result)=>{
            if(error){
                reject(error);
                return;
            }

            if(!result){
                reject(new Error("Image upload failed."));
                return;
            }

            resolve(result.public_id);
        });

        stream.on("error", reject);
        stream.end(buffer);
    });
}

export async function deleteImage(publicId: string){
    const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        type: "authenticated",
        invalidate: true
    });

    if(result.result !== "ok" && result.result !== "not found"){
        throw new Error("Image deletion failed.");
    }
}

export function fetchPostImage(publicId: string){
    const url = cloudinary.url(publicId, {
        resource_type: "image",
        type: "authenticated",
        secure: true,
        sign_url: true
    });

    return fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(15000)
    });
}