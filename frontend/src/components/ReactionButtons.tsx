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

    return(
        <div className="relative z-20 flex w-fit items-center gap-2">

            {/* Like button */}
            <Button type="button" variant="ghost"
                size="sm" aria-label="Like"
                aria-pressed={liked}
                disabled={isPending}
                onClick={()=>handleReaction("like")}
                className={liked ? "text-primary" : "text-muted-foreground"}
            >
                <ThumbsUp className={liked ? "size-4 fill-current" : "size-4"}/>
                {post.likeCount}
            </Button>

            {/* Dislike button */}
            <Button type="button" variant="ghost"
                size="sm" aria-label="Dislike"
                aria-pressed={disliked}
                onClick={()=>handleReaction("dislike")}
                className={disliked ? "text-destructive" : "text-muted-foreground"}
            >
                <ThumbsDown className={disliked ? "size-4 fill-current" : "size-4"}/>
                {post.dislikeCount}
            </Button>

            {/* Error message */}
            {isError && (
                <p role="alert" className="text-sm text-destructive">
                    Couldn't save your reaction. Try again.
                </p>
            )}

        </div>
    );
}