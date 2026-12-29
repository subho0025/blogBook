import { useState } from "react";
import { Link } from "react-router-dom";
import { useComments, type CommentRow } from "@/hooks/useComments";
import { CommentActions } from "./CommentActions";
import { CommentForm } from "./CommentForm";
import { Button } from "./ui/button";
import { ChevronDown, ChevronUp, Loader2, MessageCircle, RefreshCw, UserRound} from "lucide-react";

interface CommentItemProps {
    comment: CommentRow;
    viewerId: string | null;
    depth?: number;
}

export function CommentItem({comment, viewerId, depth = 0}: CommentItemProps){

    const [expanded, setExpanded] = useState(false);
    const [replying, setReplying] = useState(false);

    const deleted = !!comment.deletedAt;
    const pending = !!comment.pending;

    const isOwner = !!viewerId && comment.authorId === viewerId;

    const edited = !deleted &&
        Date.parse(comment.updatedAt) > Date.parse(comment.createdAt);

    const author = deleted
        ? "Deleted comment"
        : comment.authorName ?? "Unknown author";

    const profilePath = !deleted && comment.authorUsername
        ? `/u/${encodeURIComponent(comment.authorUsername)}`
        : null;

    const hasReplies = comment.replyCount > 0 &&
        !comment.id.startsWith("temp:");

    const threadClass = depth < 2 ? "ml-1 border-l-2 border-primary/20 pl-2 sm:ml-4 sm:pl-4"
        : depth < 4 ? "sm:ml-4 sm:border-l-2 sm:border-primary/20 sm:pl-4"
            : "";

    const replies = useComments(
        comment.postId,
        comment.id,
        expanded && hasReplies
    );

    return(
        <article className="min-w-0 space-y-3">

            <div className="flex items-start gap-3">

                <div className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ring-1 ${
                    deleted
                        ? "bg-muted text-muted-foreground ring-border"
                        : "bg-primary/10 text-primary ring-primary/10"
                }`}>
                    {deleted
                        ? <UserRound className="size-4"/>
                        : author.trim().charAt(0).toUpperCase() || "?"
                    }
                </div>

                <div className="min-w-0 flex-1 space-y-2">

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 wrap-anywhere">

                        {profilePath ? (
                            <Link
                                to={profilePath}
                                className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                            >
                                {author}
                            </Link>
                        ) : (
                            <span className="text-sm font-semibold text-muted-foreground">
                                {author}
                            </span>
                        )}

                        {!deleted && comment.authorUsername && (
                            <span className="text-xs text-muted-foreground">
                                @{comment.authorUsername}
                            </span>
                        )}

                        {isOwner && !deleted && (
                            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                                You
                            </span>
                        )}

                        <time
                            dateTime={comment.createdAt}
                            className="text-xs text-muted-foreground"
                        >
                            {new Date(comment.createdAt).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short"
                            })}
                        </time>

                        {edited && (
                            <span className="text-xs text-muted-foreground">
                                (edited)
                            </span>
                        )}

                        {pending && (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <Loader2 className="size-3 animate-spin"/>
                                Saving...
                            </span>
                        )}

                        {/* Keep the dialog mounted while an optimistic delete hides the author. */}
                        {viewerId && (isOwner || (deleted && pending)) &&
                            !comment.id.startsWith("temp:") && (
                                <CommentActions
                                    key={viewerId}
                                    comment={comment}
                                    viewerId={viewerId}
                                />
                        )}

                    </div>

                    <div className={`rounded-xl px-2 py-2.5 ${
                        deleted ? "bg-muted/30" : "bg-muted/50"
                    }`}>

                        <p className={`whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed ${
                            deleted
                                ? "italic text-muted-foreground"
                                : "text-foreground"
                        }`}>
                            {deleted ? "[deleted]" : comment.content}
                        </p>

                    </div>

                    <div className="flex flex-wrap items-center gap-1">

                        {viewerId && !deleted && !pending && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={()=>setReplying(!replying)}
                                aria-expanded={replying}
                                className="h-11 gap-1.5 rounded-full px-2 text-xs text-muted-foreground hover:text-primary"
                            >
                                <MessageCircle className="size-3.5"/>
                                {replying ? "Cancel reply" : "Reply"}
                            </Button>
                        )}

                        {!viewerId && !deleted && !pending && (
                            <Link
                                to="/login"
                                state={{postId: comment.postId, fromComments: true}}
                                className="inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-xs text-muted-foreground hover:bg-accent hover:text-primary"
                            >
                                <MessageCircle className="size-3.5"/>
                                Reply
                            </Link>
                        )}

                        {hasReplies && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-expanded={expanded}
                                onClick={()=>setExpanded(!expanded)}
                                className="h-11 gap-1.5 rounded-full px-2 text-xs font-medium text-primary hover:bg-primary/10 hover:text-primary"
                            >
                                {expanded
                                    ? <ChevronUp className="size-4"/>
                                    : <ChevronDown className="size-4"/>
                                }

                                {expanded
                                    ? "Hide replies"
                                    : `Show ${comment.replyCount} ${
                                        comment.replyCount === 1 ? "reply" : "replies"
                                    }`
                                }
                            </Button>
                        )}

                    </div>

                </div>

            </div>

            {replying && viewerId && (!deleted || pending) && (
                <div hidden={deleted} className="space-y-2 sm:ml-6">
                    <p className="wrap-anywhere text-xs text-muted-foreground">
                        Replying to {comment.authorUsername
                            ? `@${comment.authorUsername}`
                            : author}
                    </p>
                    <CommentForm
                        key={viewerId}
                        postId={comment.postId}
                        parentId={comment.id}
                        viewerId={viewerId}
                        onCancel={()=>setReplying(false)}
                        onSuccess={()=>{
                            setReplying(false);
                            setExpanded(true);
                        }}
                    />
                </div>
            )}

            {expanded && hasReplies && (
                <div className={`space-y-4 ${threadClass}`}>

                    {replies.isLoading && (
                        <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                            <Loader2 className="size-4 animate-spin"/>
                            Loading replies...
                        </div>
                    )}

                    {replies.isError && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 p-3">

                            <p role="alert" className="text-xs text-destructive">
                                Couldn't load replies.
                            </p>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={replies.isFetching}
                                onClick={()=>void replies.refetch()}
                                className="gap-1.5 rounded-lg"
                            >
                                <RefreshCw className={`size-3.5 ${
                                    replies.isFetching ? "animate-spin" : ""
                                }`}/>
                                Retry
                            </Button>

                        </div>
                    )}

                    {replies.isSuccess && replies.data.length === 0 && (
                        <p className="py-2 text-xs text-muted-foreground">
                            No replies found.
                        </p>
                    )}

                    {replies.data?.map(reply=>(
                        <CommentItem
                            key={reply.id}
                            comment={reply}
                            viewerId={viewerId}
                            depth={depth + 1}
                        />
                    ))}

                </div>
            )}

        </article>
    );
}
