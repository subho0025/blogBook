import { useState } from "react";
import { useCreatePost } from "@/hooks/usePosts";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function WritePage(){

    const [content, setContent] = useState("");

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

    return(
        <main className="min-h-dvh">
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

        </main>
    )
}