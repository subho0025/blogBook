import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useCreatePost } from "@/hooks/usePosts";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, RefreshCw, Send } from "lucide-react";
import { isAxiosError } from "axios";
import { authClient } from "@/lib/auth-client";

interface WritePageProps{
    userId: string;
}

// Keep drafts across route changes even if the browser blocks sessionStorage.
const fallbackDrafts = new Map<string, string>();

function readDraft(key: string){
    const fallback = fallbackDrafts.get(key);
    if(fallback !== undefined) return fallback;

    try{
        return sessionStorage.getItem(key) ?? "";
    }catch{
        return "";
    }
}

function saveDraft(key: string, value: string){
    try{
        if(value) sessionStorage.setItem(key, value);
        else sessionStorage.removeItem(key);

        fallbackDrafts.delete(key);
    }catch{
        fallbackDrafts.set(key, value);
    }
}

export function WritePage({userId} : WritePageProps){

    const draftKey = `write-draft-${userId}`;
    const [content, setContent] = useState(()=> readDraft(draftKey));
    const [checkingSession, setCheckingSession] = useState(false);
    const [checkFailed, setCheckFailed] = useState(false);
    const mounted = useRef(false);
    const submitting = useRef(false);

    const createPost = useCreatePost();
    const navigate = useNavigate();
    const {error: sessionError, isRefetching, refetch} = authClient.useSession();

    const response = isAxiosError(createPost.error) ? createPost.error.response : undefined;
    const expired = response?.status === 401;
    const accountChanged = response?.status === 409 && response.data?.code === "ACCOUNT_CHANGED";
    const authProblem = expired || accountChanged;
    const sessionCheckFailed = checkFailed || !!sessionError;
    const rechecking = checkingSession || (authProblem && isRefetching);
    const retrySession = authProblem && sessionCheckFailed;

    useEffect(()=>{
        mounted.current = true;
        return ()=>{ mounted.current = false; };
    }, []);

    function handleContentChange(value: string){
        setContent(value);
        saveDraft(draftKey, value);

        if(createPost.isError && !authProblem) createPost.reset();
    }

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

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();
        if(submitting.current || createPost.isPending || rechecking) return;

        // A failed session check must never automatically resubmit a post.
        if(retrySession){
            await checkSession();
            return;
        }

        if(!content.trim()) return;
        submitting.current = true;

        try{
            await createPost.mutateAsync({
                content: content.trim(),
                expectedAuthorId: userId
            });
        }catch(err){
            if(mounted.current && isAxiosError(err)){
                const status = err.response?.status;
                const changed = status === 409 && err.response?.data?.code === "ACCOUNT_CHANGED";
                if(status === 401 || changed) await checkSession();
            }
            return;
        }finally{
            submitting.current = false;
        }

        // A late response must not remove another account's draft or a newer edit.
        if(readDraft(draftKey) === content) saveDraft(draftKey, "");
        if(!mounted.current) return;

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

                        <Textarea value={content} onChange={(e)=>handleContentChange(e.target.value)}
                            placeholder="What's on your mind?"
                            disabled={createPost.isPending} aria-label="Editor"
                            className="min-h-48 resize-y rounded-xl border-none bg-transparent p-3 text-base leading-relaxed shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring sm:min-h-64 sm:text-lg"/>

                        {createPost.isError &&
                            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                                {getErrorMessage()}
                            </p>
                        }

                    </CardContent>

                    <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 pt-4 sm:px-6">

                        {content &&
                            <span className="text-xs tabular-nums text-muted-foreground sm:text-sm">
                                {content.length} {content.length === 1 ? "character" : "characters"}
                            </span>
                        }

                        <Button type="submit" disabled={createPost.isPending || rechecking || (!retrySession && !content.trim())}
                            className="ml-auto gap-2 rounded-xl px-5 transition-all duration-200 active:scale-95"
                        >
                            {createPost.isPending || rechecking ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    {createPost.isPending ? "Publishing..." : "Checking session..."}
                                </>
                            ) : createPost.isError ? (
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