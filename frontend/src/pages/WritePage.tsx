import { useEffect, useRef, useState, type SubmitEvent, type ChangeEvent } from "react";
import { useDraft } from "@/hooks/useDraft";
import { useCreatePost } from "@/hooks/usePosts";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, RefreshCw, Send } from "lucide-react";
import { isAxiosError } from "axios";
import { authClient } from "@/lib/auth-client";
import { ImagePlus, X } from "lucide-react";

interface WritePageProps{
    userId: string;
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const IMAGE_TYPES = [
    "image/jpg",
    "image/jpeg",
    "image/png",
    "image/webp"
];

export function WritePage({userId} : WritePageProps){

    const {data: session, error: sessionError, isRefetching, refetch} = authClient.useSession();
    const {content, publishing, error, edit, beginPublish, finishPublish} = useDraft(userId, session?.session.id);
    const [checkingSession, setCheckingSession] = useState(false);
    const [checkFailed, setCheckFailed] = useState(false);
    const mounted = useRef(false);

    const createPost = useCreatePost();
    const navigate = useNavigate();

    const response = isAxiosError(error) ? error.response : undefined;
    const expired = response?.status === 401;
    const accountChanged = response?.status === 409 && response.data?.code === "ACCOUNT_CHANGED";
    const authProblem = expired || accountChanged;
    const sessionCheckFailed = checkFailed || !!sessionError;
    const rechecking = checkingSession || (authProblem && isRefetching);
    const retrySession = authProblem && sessionCheckFailed;

    const [image, setImage] = useState<File | null>(null);
    const [imageError, setImageError] = useState("");

    const imageInput = useRef<HTMLInputElement>(null);
    const imagePreview = useRef<HTMLImageElement>(null);

    useEffect(()=>{
        if(!image || !imagePreview.current) return;

        const url = URL.createObjectURL(image);

        imagePreview.current.src = url;

        return ()=>{
            URL.revokeObjectURL(url);
        };
    }, [image]);

    useEffect(()=>{
        mounted.current = true;
        return ()=>{ mounted.current = false; };
    }, []);

    async function checkSession(){
        if(checkingSession) return;

        setCheckingSession(true);
        setCheckFailed(false);

        try{
            await refetch();
        }catch{
            setCheckFailed(true);
        }finally{
            setCheckingSession(false);
        }
    }

    function handleImageChange(event: ChangeEvent<HTMLInputElement>){
        const file = event.target.files?.[0];

        event.target.value = "";

        if(!file) return;
        if(!IMAGE_TYPES.includes(file.type)){
            setImageError("Only JPEG, PNG and WebP images are allowed.");
            return;
        }

        if(file.size > MAX_IMAGE_SIZE){
            setImageError("Image cannot exceed 5 MB.");
            return;
        }

        setImage(file);
        setImageError("");
    }

    function removeImage(){
        setImage(null);
        setImageError("");
    }

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();
        if(publishing || rechecking) return;

        // A failed session check must never automatically resubmit a post.
        if(retrySession){
            await checkSession();
            return;
        }

        if(!content.trim() || !beginPublish()) return;

        try{
            await createPost.mutateAsync({
                content: content.trim(),
                expectedAuthorId: userId,
                ...(image && {image})
            });
        }catch(err){
            const response = isAxiosError(err) ? err.response : undefined;

            const authFailure = response?.status === 401 ||
                (response?.status === 409 && response.data?.code === "ACCOUNT_CHANGED");

            finishPublish({ok: false, error: err, authFailure});

            if(authFailure) await checkSession();

            return;
        }

        const unchanged = finishPublish({ok: true});
        if(!mounted.current || !unchanged) return;

        setImage(null);

        if(sessionError) void checkSession();
        navigate("/", {replace: true});
    }

    function getErrorMessage(){
        if(authProblem){
            if(rechecking) return "Checking your session...";
            if(sessionCheckFailed) return "Could not check your session. Your draft is still here.";
            if(accountChanged) return "Your account changed. Check your account before retrying.";
            return "Your session changed. Check your account before retrying.";
        }

        if(!response) return "Could not confirm publication. Check the feed before retrying.";
        if(response.status === 400) return "Check your post and try again.";
        if(response.status === 413){
            if(response.data?.code === "PAYLOAD_TOO_LARGE" || !image){
                return "Post is too long. Shorten your text and try again.";
            }
            return "Image is too large. Choose an image up to 5 MB.";
        }
        if(response.status === 415) return "Choose a JPEG, PNG or WebP image.";
        if(response.status === 429) return "Too many requests. Wait a moment before retrying.";
        if(response.status === 502 && response.data?.message === "Image upload failed."){
            return "Image upload failed. Retry or remove the image.";
        }
        if(response.status === 503) return "Publishing is temporarily unavailable. Try again shortly.";
        if(response.status === 403) return "You do not have permission to publish this post.";
        return "Failed to publish post. Please retry.";
    }

    return(
        <main className="mx-auto w-full max-w-2xl space-y-6 px-3 py-4 sm:px-6 sm:py-6">

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Write a post
            </h1>

            <form onSubmit={handleSubmit}>
                <Card className="gap-4 rounded-2xl py-5 shadow-sm">

                    <CardContent className="space-y-4 px-4 sm:px-6">

                        <Textarea value={content} onChange={(e)=>edit(e.target.value, authProblem)}
                            placeholder="What's on your mind?"
                            disabled={publishing} aria-label="Editor"
                            className="min-h-48 resize-y rounded-xl border-none bg-transparent p-3 text-base leading-relaxed shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring sm:min-h-64 sm:text-lg"/>

                        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                            <span>JPEG, PNG or WebP · Up to 5 MB</span>

                            <span className="tabular-nums">
                                {content.length} {content.length === 1 ? "character" : "characters"}
                            </span>
                        </div>

                        <input ref={imageInput} type="file"
                            accept={IMAGE_TYPES.join(",")}
                            onChange={handleImageChange}
                            disabled={publishing} hidden
                        />

                        {image && (
                            <figure className="overflow-hidden rounded-xl border bg-muted/30">

                                <img
                                    ref={imagePreview}
                                    alt="Selected image preview"
                                    className="max-h-96 w-full object-contain"
                                />

                                <figcaption className="flex items-center gap-3 border-t bg-card py-1 pl-3 pr-1 text-sm">

                                    <span
                                        className="min-w-0 flex-1 truncate"
                                        title={image.name}
                                    >
                                        {image.name}
                                    </span>

                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                        {Math.ceil(image.size / 1024)} KB
                                    </span>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Remove image"
                                        disabled={publishing}
                                        onClick={removeImage}
                                        className="size-11 rounded-full hover:text-destructive"
                                    >
                                        <X className="size-4"/>
                                    </Button>

                                </figcaption>
                            </figure>
                        )}

                        {imageError &&
                            <p role="alert" className="text-sm text-destructive">
                                {imageError}
                                {image && " The previous image is still attached."}
                            </p>
                        }

                        {!!error &&
                            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                                {getErrorMessage()}
                            </p>
                        }

                    </CardContent>

                    <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 pt-4 sm:px-6">

                        <Button type="button" variant="ghost"
                            size="sm" disabled={publishing}
                            onClick={()=>imageInput.current?.click()}
                            className="h-11 gap-1.5 rounded-xl px-1 text-primary hover:text-primary sm:px-3"
                        >
                            <ImagePlus className="size-5"/>
                            {image ? "Replace image" : "Add image"}
                        </Button>

                        <Button type="submit" disabled={publishing || rechecking || (!retrySession && !content.trim())}
                            className="ml-auto h-11 gap-2 rounded-xl px-3 sm:px-5"
                        >
                            {publishing || rechecking ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    {publishing ? "Publishing..." : "Checking session..."}
                                </>
                            ) : error ? (
                                <>
                                    <RefreshCw className="size-4" />
                                    {retrySession ? "Check session again" : "Retry"}
                                </>
                            ) : (
                                <>
                                    <Send className="size-4" />
                                    Publish
                                </>
                            )}                                             
                        </Button>

                    </CardFooter>

                </Card>
            </form>

        </main>
    );
}