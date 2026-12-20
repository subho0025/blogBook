import { useState, type SubmitEvent } from "react";
import { useCreatePost } from "@/hooks/usePosts";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, RefreshCw, Send } from "lucide-react";
import { isAxiosError } from "axios";

export function WritePage(){

    const [content, setContent] = useState("");

    const createPost = useCreatePost();
    const navigate = useNavigate();

    const expired = isAxiosError(createPost.error) && createPost.error.response?.status === 401;

    function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();
        
        if (!content.trim() || createPost.isPending || expired) return;

        createPost.mutate({content: content.trim()},{
            onSuccess: ()=>{
                setContent("");
                navigate("/", {replace: true})
            }
        });

    }

    return(
        <main className="mx-auto w-full max-w-2xl space-y-6 px-3 py-4 sm:px-6 sm:py-6">

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Write a post
            </h1>

            <form onSubmit={handleSubmit}>
                <Card className="gap-4 rounded-2xl py-5 shadow-sm">

                    <CardContent className="space-y-4 px-4 sm:px-6">

                        <Textarea value={content} onChange={(e)=>{setContent(e.target.value); if(createPost.isError && !expired) createPost.reset();}}
                                    placeholder="What's on your mind?" 
                                    disabled={createPost.isPending} aria-label="Editor" 
                                    className="min-h-48 resize-y rounded-xl border-none bg-transparent p-3 text-base leading-relaxed shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-1 focus-visible:ring-ring sm:min-h-64 sm:text-lg"/>

                        {createPost.isError &&
                            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                                {expired
                                    ? "Session expired. Copy your draft before signing in again."
                                    : "Failed to publish post. Please retry."
                                }
                            </p>
                        }

                    </CardContent>

                    <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 pt-4 sm:px-6">

                        {content &&
                            <span className="text-xs tabular-nums text-muted-foreground sm:text-sm">
                                {content.length} {content.length === 1 ? "character" : "characters"}
                            </span>
                        }

                        <Button type="submit" disabled={createPost.isPending || !content.trim() || expired}
                            className="ml-auto gap-2 rounded-xl px-5 transition-all duration-200 active:scale-95"
                        >
                            {createPost.isPending ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Publishing...
                                </>
                            ) : expired ? (
                                <>
                                    Session expired
                                </>
                            ) : createPost.isError ? (
                                <>
                                    <RefreshCw className="size-4" />
                                    Retry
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
    )
}