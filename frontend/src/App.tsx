import { useState } from "react";
import { usePosts, useCreatePost } from "./hooks/usePosts";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

function App() {
  const [content, setContent] = useState("");

  const { data: posts, isPending, isError } = usePosts();
  const createPost = useCreatePost();

  function handleSubmit() {
    if (!content.trim()) return;

    createPost.mutate(
      { content },
      {
        onSuccess: () => setContent(""),
      }
    );
  }

  return (
    <main className="max-w-xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">Blogger</h1>

      <Textarea
        placeholder="What's on your mind?"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <Button
        onClick={handleSubmit}
        disabled={createPost.isPending || !content.trim()}
      >
        {createPost.isPending ? "Posting..." : "Post"}
      </Button>

      {createPost.isError && (
        <p>Failed to create post.</p>
      )}

      <hr />

      {isPending && <p>Loading posts...</p>}
      {isError && <p>Failed to load posts.</p>}

      {posts?.map((post) => (
        <Card key={post.id}>
          <CardContent className="space-y-2">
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

export default App;