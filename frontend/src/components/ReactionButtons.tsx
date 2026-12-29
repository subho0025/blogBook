import { useReaction } from "@/hooks/useReactions";
import type { Post, Reaction } from "@/types/post";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useRef } from "react";

interface ReactionButtonsProps{
    post: Post;
}

export function ReactionButtons({post}: ReactionButtonsProps){

    const {react, isPending, isError} = useReaction(post);
    const navigate = useNavigate();

    const liked = (post.viewerReaction==="like");
    const disliked = (post.viewerReaction==="dislike");

    const location = useLocation();
    const handled = useRef<string | null>(null);

    function handleReaction(choice: Reaction){
        if(!post.viewerId){
            navigate("/login", {state: {postId: post.id, choice}});
            return;
        }
        if(isPending) return;
        react(choice);
    }

    useEffect(()=>{
        const pending = location.state;
        if(!post.viewerId ||
            pending?.postId !== post.id ||
            pending.viewerId !== post.viewerId ||
            handled.current === location.key) return;
        handled.current = location.key;
        navigate(location.pathname, {
            replace: true,
            state: null
        });
        if(post.viewerReaction !== pending.choice){
            react(pending.choice);
        }
    },[location, navigate, post, react]);

    const reactionClass =
        "h-11 min-w-11 gap-1.5 rounded-full px-3 text-sm " +
        "tabular-nums text-muted-foreground ";

    return(
        <div className="relative z-20 flex max-w-full flex-wrap items-center gap-1">

            <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Like"
                aria-pressed={liked}
                disabled={isPending}
                onClick={()=>handleReaction("like")}
                className={reactionClass +
                    "hover:text-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"}
            >
                <ThumbsUp className={liked ? "size-4 fill-current" : "size-4"}/>
                {post.likeCount}
            </Button>

            <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Dislike"
                aria-pressed={disliked}
                disabled={isPending}
                onClick={()=>handleReaction("dislike")}
                className={reactionClass +
                    "hover:text-destructive aria-pressed:bg-destructive/10 aria-pressed:text-destructive"}
            >
                <ThumbsDown className={disliked ? "size-4 fill-current" : "size-4"}/>
                {post.dislikeCount}
            </Button>

            {isError && (
                <p role="alert" className="basis-full text-sm text-destructive">
                    Couldn't save your reaction. Try again.
                </p>
            )}

        </div>
    );
}