import { useState, type SubmitEvent } from "react";
import { useCreateComment } from "@/hooks/useComments";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { isAxiosError } from "axios";

interface CommentFormProps {
    postId: string;
    viewerId: string;
    parentId?: string;
    onSuccess?: ()=>void;
    onCancel?: ()=>void;
}

export function CommentForm({
    postId, viewerId, parentId, onSuccess, onCancel
}: CommentFormProps){

    const [content, setContent] = useState("");

    const create = useCreateComment();

    const isReply = !!parentId;
    const invalid = !content.trim() || content.length > 2000;

    const errorMessage = isAxiosError<{message?: string}>(create.error)
        ? create.error.response?.data?.message ?? "Couldn't send your comment."
        : "Couldn't send your comment. Please try again.";

    function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();

        if(invalid || create.isPending) return;

        create.mutate({
            postId,
            parentId,
            content: content.trim(),
            expectedUserId: viewerId
        },{
            onSuccess: ()=>{
                setContent("");
                onSuccess?.();
            }
        });
    }

    return(
        <form
            onSubmit={handleSubmit}
            aria-busy={create.isPending}
            className="space-y-3 rounded-2xl border border-border/70 bg-card p-3 shadow-sm sm:p-4"
        >

            <Textarea
                value={content}
                onChange={event=>{
                    setContent(event.target.value);
                    if(create.isError) create.reset();
                }}
                placeholder={isReply ? "Write a reply..." : "Join the conversation..."}
                aria-label={isReply ? "Write a reply" : "Write a comment"}
                maxLength={2000}
                disabled={create.isPending}
                className="min-h-24 max-h-[40dvh] resize-y rounded-xl border-border/60 bg-background text-base leading-relaxed placeholder:text-muted-foreground/70"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">

                <span className={`text-xs tabular-nums font-medium ${
                    content.length >= 1900
                        ? "text-destructive"
                        : "text-muted-foreground"
                }`}>
                    {content.length.toLocaleString()} / 2,000
                </span>

                <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-2">

                    {onCancel && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={create.isPending}
                            onClick={onCancel}
                            className="h-11 rounded-full px-3 text-muted-foreground"
                        >
                            Cancel
                        </Button>
                    )}

                    <Button
                        type="submit"
                        size="sm"
                        disabled={invalid || create.isPending}
                        className="h-11 gap-2 rounded-full px-4 font-medium"
                    >
                        {create.isPending
                            ? <Loader2 className="size-4 animate-spin"/>
                            : <Send className="size-4"/>
                        }

                        {create.isPending
                            ? (isReply ? "Replying..." : "Posting...")
                            : (isReply ? "Reply" : "Comment")
                        }
                    </Button>

                </div>
            </div>

            {create.isError && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive"
                >
                    <AlertCircle className="mt-0.5 size-4 shrink-0"/>
                    <span>{errorMessage}</span>
                </div>
            )}

        </form>
    );
}