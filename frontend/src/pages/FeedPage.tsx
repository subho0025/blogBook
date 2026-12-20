import { usePosts } from "../hooks/usePosts";

import { Card, CardContent } from "@/components/ui/card";

export function FeedPage() {

  const { data: posts, isPending, isError } = usePosts();

  return (
    <main className="max-w-xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Blogger</h1>

      {isPending && <p>Loading posts...</p>}
      {isError && <p>Failed to load posts.</p>}

      {posts?.map((post) => (
        <Card key={post.id}>
          <CardContent className="space-y-2">
            <p className="font-semibold">
                {post.authorName ?? "Unknown author"}
            </p>
            <p>{post.content}</p>
            <p className="text-sm text-muted-foreground">
              {new Date(post.createdAt).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      ))}
    </main>
  );
}