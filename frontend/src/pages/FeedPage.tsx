import { PostCard } from "@/components/PostCard";
import { usePosts } from "../hooks/usePosts";
import { Button } from "@/components/ui/button";
import { FileText, RefreshCw } from "lucide-react";

export function FeedPage({viewerId}: {viewerId: string | null}){

  const {data: posts, isPending, isError, isFetching, refetch} = usePosts(viewerId);

  return (
    <main className="mx-auto w-full max-w-2xl space-y-5 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      
      <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Latest Posts
          </h1>

          {!isPending && !isError && (
              <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Refresh feed"
                  title="Refresh feed"
                  disabled={isFetching}
                  onClick={()=>void refetch()}
                  className="size-11 rounded-full text-muted-foreground hover:text-primary"
              >
                  <RefreshCw className={isFetching ? "motion-safe:animate-spin" : ""}/>
              </Button>
          )}
      </div>

      {isPending &&
        <div className="space-y-4" role="status" aria-label="Loading posts">
          {[1, 2, 3].map((item) => (
            <div key={item} className="animate-pulse space-y-4 rounded-2xl border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="size-11 shrink-0 rounded-full bg-muted" />

                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 rounded bg-muted" />
                  <div className="h-3 w-1/2 rounded bg-muted" />
                </div>
              </div>

              <div className="h-4 w-full rounded bg-muted" />
              <div className="h-4 w-2/3 rounded bg-muted" />
            </div>
          ))}
        </div>
      }

      {isError &&
        <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center">
          <p className="text-sm font-medium text-destructive">
            {posts === undefined ? "Failed to load posts."
              : posts.length === 0 ? "Could not check for new posts."
                                   : "Could not refresh the feed. Showing saved results."}
          </p>

          <Button type="button" variant="outline" size="sm" disabled={isFetching} onClick={()=> void refetch()}>
            <RefreshCw className={isFetching ? "size-4 animate-spin" : "size-4"} />
            {isFetching ? "Retrying..." : "Retry"}
          </Button>
        </div>
      }

      {!isPending && !isError && posts?.length === 0 &&
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center">
          <FileText className="size-10 text-muted-foreground" />

          <p className="text-lg font-semibold">No posts yet</p>

          <p className="text-sm text-muted-foreground">
            Be the first to share something.
          </p>
        </div>
      }

      {posts?.map((post) => (<PostCard key={post.id} post={post} clickable={true} />))}

    </main>
  );
}