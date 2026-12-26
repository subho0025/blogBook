import type { Post } from "@/types/post";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { ReactionButtons } from "./ReactionButtons";

export interface PostCardProps{
    post: Post;
    clickable: boolean;
}

export function PostCard({post, clickable} : PostCardProps){

    const author = post.authorName ?? "Unknown author";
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

                <div className="min-w-0 space-y-1">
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

                    <p className="text-xs text-muted-foreground sm:text-sm">
                        {new Date(post.createdAt).toLocaleString("en-IN", {dateStyle: "medium", timeStyle: "short"})}
                    </p>
                </div>

            </CardHeader>

            <CardContent className="whitespace-pre-wrap wrap-anywhere px-4 text-sm leading-relaxed text-card-foreground sm:px-6 sm:text-base">
                {post.content}
            </CardContent>

            <CardFooter className="px-4 sm:px-6">
                <ReactionButtons post={post}/>
            </CardFooter>

        </Card>
    );
}