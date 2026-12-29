import { useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { ReactionButtons } from "./ReactionButtons";
import type { Post } from "@/types/post";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Link, useLocation } from "react-router-dom";
import { PostImage } from "./PostImage";

export interface PostCardProps{
    post: Post;
    clickable: boolean;
}

// The section may mount after the router processes the fragment on a cold load.
function CommentAnchor(){
    const {hash, key} = useLocation();

    useEffect(()=>{
        if(hash !== "#comments") return;
        const section = document.getElementById("comments");
        if(!section) return;

        section.tabIndex = -1;
        section.focus({preventScroll: true});
        section.scrollIntoView({block: "start"});
    }, [hash, key]);

    return null;
}

export function PostCard({post, clickable} : PostCardProps){

    const count = (post.commentCount ?? 0).toLocaleString("en-IN");
    const author = post.authorName?.trim() || "Unknown author";
    const profilePath = post.authorUsername
        ? `/u/${encodeURIComponent(post.authorUsername)}`
        : null;

    const avatar = (
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary ring-1 ring-primary/10 sm:size-12">
            {author.trim().charAt(0).toUpperCase() || "?"}
        </div>
    );

    return(
        <Card className="relative w-full gap-4 rounded-2xl border-border/70 bg-card py-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:gap-5 sm:py-6">

            {clickable &&
                <Link to={`/posts/${post.id}`}
                    aria-label={`View post by ${post.authorName ?? "Unknown author"}`}
                    className="absolute inset-0 z-10 rounded-[inherit] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
            }

            <CardHeader className="flex flex-row items-center gap-3 px-4 sm:gap-4 sm:px-6">

                {profilePath ? (
                    <Link to={profilePath}
                        aria-label={`View ${author}'s profile`}
                        className="relative z-20 shrink-0 rounded-full transition-opacity hover:opacity-80"
                    >
                        {avatar}
                    </Link>
                ) : avatar}

                <div className="min-w-0 flex-1 space-y-1">
                    {profilePath ? (
                        <Link to={profilePath}
                            className="relative z-20 block w-fit max-w-full truncate text-sm font-semibold text-foreground hover:text-primary hover:underline sm:text-base"
                        >
                            {author}
                        </Link>
                    ) : (
                        <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                            {author}
                        </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground sm:text-sm">
                        {post.authorUsername && (
                            <span className="max-w-full truncate">
                                @{post.authorUsername}
                            </span>
                        )}

                        <time dateTime={post.createdAt}>
                            {new Date(post.createdAt).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short"
                            })}
                        </time>
                    </div>
                </div>

            </CardHeader>

            <CardContent className="space-y-4 px-4 sm:px-6">
                <p className="whitespace-pre-wrap wrap-anywhere text-base leading-7">
                    {post.content}
                </p>

                {post.hasImage &&
                    <PostImage key={post.id} postId={post.id} author={author}/>
                }
            </CardContent>

            <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border/60 bg-transparent px-4 py-2.5 sm:px-6">
                <ReactionButtons post={post}/>

                <Link
                    to={`/posts/${encodeURIComponent(post.id)}#comments`}
                    replace={!clickable}
                    aria-label={`View ${count} ${post.commentCount === 1 ? "comment" : "comments"}`}
                    className="relative z-20 ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <MessageCircle aria-hidden="true" className="size-4"/>
                    <span className="tabular-nums">{count}</span>
                </Link>
            </CardFooter>

            {!clickable && <CommentAnchor/>}
        </Card>
    );
}
