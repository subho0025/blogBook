import { Link } from "react-router-dom";
import { MessageCircle, RefreshCw } from "lucide-react";
import { useComments } from "@/hooks/useComments";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";
import { Button } from "./ui/button";

interface CommentSectionProps {
    postId: string;
    viewerId: string | null;
    commentCount: number;
}

export function CommentSection({postId, viewerId, commentCount}: CommentSectionProps){
    const comments = useComments(postId);

    return(
        <section id="comments" aria-labelledby="comments-title" className="min-w-0 scroll-mt-24 space-y-5">
            <div className="flex items-center gap-2">
                <MessageCircle aria-hidden="true" className="size-5 text-primary"/>
                <h2 id="comments-title" className="text-lg font-semibold tracking-tight">
                    Comments
                </h2>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums">
                    {commentCount.toLocaleString("en-IN")}
                </span>
            </div>

            {viewerId ? (
                <CommentForm key={viewerId} postId={postId} viewerId={viewerId}/>
            ) : (
                <p className="rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm text-muted-foreground">
                    <Link to="/login" state={{postId, fromComments: true}}
                        className="font-medium text-primary underline-offset-4 hover:underline">
                        Sign in
                    </Link>{" "}to join the conversation.
                </p>
            )}

            {comments.isLoading && (
                <div role="status" aria-label="Loading comments" className="space-y-5 motion-safe:animate-pulse">
                    {[1, 2].map(id=>(
                        <div key={id} className="flex gap-3">
                            <div className="size-9 rounded-full bg-muted"/>
                            <div className="flex-1 space-y-2">
                                <div className="h-3 w-1/3 rounded-full bg-muted"/>
                                <div className="h-12 rounded-xl bg-muted/60"/>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {comments.isError && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 p-3">
                    <p role="alert" className="text-sm text-destructive">
                        {comments.data ? "Couldn't refresh comments." : "Couldn't load comments."}
                    </p>
                    <Button type="button" size="sm" variant="outline" disabled={comments.isFetching}
                        onClick={()=>void comments.refetch()} className="rounded-full">
                        <RefreshCw className={comments.isFetching ? "size-4 motion-safe:animate-spin" : "size-4"}/>
                        Retry
                    </Button>
                </div>
            )}

            {comments.isSuccess && comments.data.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                    No comments yet. Be the first to reply.
                </p>
            )}

            {comments.data && comments.data.length > 0 && (
                <div className="divide-y divide-border/60">
                    {comments.data.map(comment=>(
                        <div key={comment.id} className="py-5 first:pt-0 last:pb-0">
                            <CommentItem comment={comment} viewerId={viewerId}/>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}
