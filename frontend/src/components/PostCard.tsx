import type { Post } from "@/types/post";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export interface PostCardProps{
    post: Post;
}

export function PostCard({post} : PostCardProps){

    const author = post.authorName ?? "Unknown author";

    return(
        <Card className="w-full gap-4 rounded-2xl border-border/70 bg-card py-4 shadow-sm transition-shadow duration-200 hover:shadow-md sm:gap-5 sm:py-6">

            <CardHeader className="flex flex-row items-center gap-3 px-4 sm:gap-4 sm:px-6">

                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary ring-1 ring-primary/10 sm:size-12">
                    {author.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                        {author}
                    </p>

                    <p className="text-xs text-muted-foreground sm:text-sm">
                        {new Date(post.createdAt).toLocaleString("en-IN", {dateStyle: "medium", timeStyle: "short"})}
                    </p>
                </div>

            </CardHeader>

            <CardContent className="whitespace-pre-wrap wrap-anywhere px-4 text-sm leading-relaxed text-card-foreground sm:px-6 sm:text-base">
                {post.content}
            </CardContent>

        </Card>
    );
}