import { useState } from "react";
import { ImageOff, RefreshCw } from "lucide-react";
import { getPostImageUrl } from "@/api/posts";
import { Button } from "./ui/button";

interface PostImageProps{
    postId: string;
    author: string;
}

export function PostImage({postId, author}: PostImageProps){

    const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

    return(
        <div className="relative aspect-4/3 overflow-hidden rounded-xl border border-border/60 bg-muted/30 sm:aspect-video">

            {status === "loading" &&
                <div
                    role="status"
                    aria-label="Loading image"
                    className="absolute inset-0 bg-muted motion-safe:animate-pulse"
                />
            }

            {status === "error" ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">
                    <ImageOff className="size-8" />

                    <p className="text-sm">
                        Couldn't load image.
                    </p>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={()=>setStatus("loading")}
                        className="relative z-20 gap-2 rounded-xl"
                    >
                        <RefreshCw className="size-4" />
                        Retry
                    </Button>
                </div>
            ) : (
                <img
                    crossOrigin="anonymous"
                    src={getPostImageUrl(postId)}
                    alt={`Image attached to ${author}'s post`}
                    loading="lazy"
                    decoding="async"
                    onLoad={()=>setStatus("loaded")}
                    onError={()=>setStatus("error")}
                    className={`h-full w-full object-contain transition-opacity duration-300 ${
                        status === "loaded" ? "opacity-100" : "opacity-0"
                    }`}
                />
            )}

        </div>
    );
}