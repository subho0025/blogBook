import { PostActions } from "@/components/PostActions";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { usePost } from "@/hooks/usePosts";
import { isAxiosError } from "axios";
import { ArrowLeft, CircleAlert, FileQuestion, Link2Off, RefreshCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { CommentSection } from "@/components/CommentSection";

export function PostPage({viewerId}: {viewerId: string | null}){

    const {id} = useParams();

    const {data: post, isPending, isError, error, isFetching, refetch} = usePost(id ?? "", viewerId);

    const notFound = isAxiosError(error) && error.response?.status === 404;

    const isOwner = !!viewerId && viewerId === post?.authorId;

    return(
        <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">

            <header className="space-y-4">
                <Link to="/"
                    className="group inline-flex w-fit items-center gap-2 rounded-full border border-border/70 bg-card px-4 py-2 text-sm font-medium text-muted-foreground transition-all duration-200 hover:border-primary/30 hover:bg-primary/5 hover:text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <ArrowLeft className="size-4 motion-safe:transition-transform motion-safe:group-hover:-translate-x-0.5" />
                    Back to feed
                </Link>
                {isOwner && post && !notFound &&
                    <PostActions key={post.id} post={post}/>
                }
            </header>

            {!id && 
                <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 bg-card p-8 text-center sm:p-12">
                    <div className="rounded-full bg-muted p-4 text-muted-foreground">
                        <Link2Off className="size-7" />
                    </div>
                    <h2 className="text-lg font-semibold">
                        Broken link
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        This link doesn't point to a valid post.
                    </p>
                    <Link to="/" className="mt-2 text-sm font-medium text-primary hover:underline">
                        Return to feed
                    </Link>
                </div>
            }

            {id && isPending &&
                <div role="status" aria-label="Loading post">

                    <div className="space-y-6 rounded-2xl border border-border/70 bg-card p-5 motion-safe:animate-pulse sm:p-6">
                        <div className="flex items-center gap-3">
                            <div className="size-12 shrink-0 rounded-full bg-muted" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-1/3 rounded-full bg-muted" />
                                <div className="h-3 w-1/4 rounded-full bg-muted" />
                            </div>
                        </div>
                        <div className="space-y-3">
                            <div className="h-4 w-full rounded-full bg-muted" />
                            <div className="h-4 w-5/6 rounded-full bg-muted" />
                            <div className="h-4 w-2/3 rounded-full bg-muted" />
                        </div>
                    </div>
                </div>
            }

            {id && notFound &&
                <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 bg-card p-8 text-center sm:p-12">
                    <div className="rounded-full bg-muted p-4 text-muted-foreground">
                        <FileQuestion className="size-7" />
                    </div>
                    <h2 className="text-lg font-semibold">
                        Post not found
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        This post may have been deleted or no longer exists.
                    </p>
                    <Link to="/" className="mt-2 text-sm font-medium text-primary hover:underline">
                        Return to feed
                    </Link>
                </div>
            }

            {id && isError && !notFound && !post &&
                <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center sm:p-12">
                    <div className="rounded-full bg-destructive/10 p-4 text-destructive">
                        <CircleAlert className="size-7" />
                    </div>
                    <h2 className="text-lg font-semibold">
                        Unable to load post
                    </h2>
                    <p className="text-sm text-muted-foreground">
                        {error.message}
                    </p>
                    <Button type="button" variant="outline" size="sm"
                        disabled={isFetching} onClick={()=> void refetch()}
                        className="mt-2">
                        <RefreshCw className={isFetching ? "size-4 motion-safe:animate-spin" : "size-4"} />
                        {isFetching ? "Retrying..." : "Try again"}
                    </Button>
                </div>
            }

            {id && post && isError && !notFound &&
                <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-3">
                    <CircleAlert className="size-4 shrink-0 text-muted-foreground" />
                    <p className="flex-1 text-sm text-muted-foreground">
                        Couldn't refresh the post.
                    </p>
                    <Button type="button" variant="ghost" size="sm"
                        disabled={isFetching} onClick={()=> void refetch()}
                    >
                        <RefreshCw className={isFetching ? "size-4 motion-safe:animate-spin" : "size-4"} />
                        {isFetching ? "Retrying..." : "Retry"}
                    </Button>
                </div>
            }

            {id && post && !notFound && <PostCard post={post} clickable={false} />}
            {id && post && !notFound && (
                <CommentSection
                    key={post.id}
                    postId={post.id}
                    viewerId={viewerId}
                    commentCount={post.commentCount ?? 0}
                />
            )}

        </main>
    )

}