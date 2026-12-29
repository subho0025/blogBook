import { useState, type SubmitEvent } from "react";
import { isAxiosError } from "axios";
import { Ellipsis, Loader2, Pencil, Trash2 } from "lucide-react";
import { useDeleteComment, useUpdateComment, type CommentRow } from "@/hooks/useComments";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger} from "./ui/dropdown-menu";
import {Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle} from "./ui/dialog";
import {AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle} from "./ui/alert-dialog";

interface CommentActionsProps {
    comment: CommentRow;
    viewerId: string;
}

function errorMessage(error: unknown, fallback: string){
    const message = isAxiosError<{message?: string}>(error)
        ? error.response?.data?.message
        : undefined;
    return typeof message === "string" && message.trim() ? message : fallback;
}

export function CommentActions({comment, viewerId}: CommentActionsProps){
    const [action, setAction] = useState<"edit" | "delete" | null>(null);
    const [content, setContent] = useState("");
    const update = useUpdateComment();
    const remove = useDeleteComment();

    const busy = update.isPending || remove.isPending || !!comment.pending;
    const canManage = !!viewerId && viewerId === comment.authorId &&
        !comment.deletedAt && !comment.id.startsWith("temp:");
    const trimmed = content.trim();
    const invalid = busy || !canManage || !trimmed ||
        content.length > 2000 || trimmed === comment.content;

    function handleEdit(){
        if(!canManage || busy) return;
        update.reset();
        setContent(comment.content);
        setAction("edit");
    }

    function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();
        if(invalid) return;

        update.mutate({comment, content: trimmed, expectedUserId: viewerId}, {
            onSuccess: ()=>setAction(null)
        });
    }

    function handleDelete(){
        if(!canManage || busy) return;
        remove.reset();
        setAction("delete");
    }

    function handleConfirmDelete(){
        if(!canManage || busy) return;
        remove.mutate({comment, expectedUserId: viewerId}, {
            onSuccess: ()=>setAction(null)
        });
    }

    function handleOpenChange(open: boolean){
        if(!open && !busy) setAction(null);
    }

    // The optimistic delete temporarily clears authorId before the server responds.
    if(!canManage && !(action === "delete" && comment.pending)) return null;

    return(
        <>
            <DropdownMenu>
                <DropdownMenuTrigger
                    aria-label="Comment options"
                    disabled={busy || !canManage}
                    className="ml-auto inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-50 data-popup-open:bg-accent"
                >
                    <Ellipsis className="size-4"/>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={6} className="w-40 rounded-xl p-1.5 shadow-lg">
                    <DropdownMenuItem onClick={handleEdit} className="cursor-pointer gap-2 rounded-lg py-2">
                        <Pencil/> Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem onClick={handleDelete} variant="destructive"
                        className="cursor-pointer gap-2 rounded-lg py-2">
                        <Trash2/> Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={action === "edit"} onOpenChange={handleOpenChange}>
                <DialogContent showCloseButton={false}
                    className="max-h-[90dvh] overflow-y-auto rounded-2xl bg-card sm:max-w-lg">
                    <DialogHeader className="text-left">
                        <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                            <Pencil className="size-4 text-primary"/> Edit comment
                        </DialogTitle>
                        <DialogDescription>
                            Your comment will be marked as edited.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} aria-busy={update.isPending} className="space-y-4">
                        <div className="space-y-1.5">
                            <Textarea
                                aria-label="Comment text"
                                value={content}
                                onChange={event=>{
                                    setContent(event.target.value);
                                    if(update.isError) update.reset();
                                }}
                                maxLength={2000}
                                disabled={busy}
                                className="max-h-[45dvh] min-h-32 resize-y rounded-xl bg-background p-3 leading-relaxed"
                            />
                            <p className="text-right text-xs text-muted-foreground tabular-nums">
                                {content.length.toLocaleString("en-IN")} / 2,000
                            </p>
                        </div>
                        {update.isError && (
                            <p role="alert" className="text-sm text-destructive">
                                {errorMessage(update.error, "Couldn't save your changes. Please try again.")}
                            </p>
                        )}
                        <DialogFooter>
                            <Button type="button" variant="outline" disabled={busy}
                                onClick={()=>setAction(null)} className="h-11 rounded-full">
                                Cancel
                            </Button>
                            <Button type="submit" disabled={invalid} className="h-11 rounded-full">
                                {update.isPending && <Loader2 className="size-4 motion-safe:animate-spin"/>}
                                {update.isPending ? "Saving..." : "Save changes"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog open={action === "delete"} onOpenChange={handleOpenChange}>
                <AlertDialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl bg-card">
                    <AlertDialogHeader className="gap-2">
                        <div className="rounded-full bg-destructive/10 p-2.5 text-destructive">
                            <Trash2 className="size-5"/>
                        </div>
                        <AlertDialogTitle className="text-lg font-semibold">
                            Delete comment?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="leading-relaxed">
                            Your comment will be replaced with [deleted]. Existing replies will stay visible.
                            You can’t undo this.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {remove.isError && (
                        <p role="alert" className="text-sm text-destructive">
                            {errorMessage(remove.error, "Couldn't delete your comment. Please try again.")}
                        </p>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={busy} className="h-11 rounded-full">
                            Cancel
                        </AlertDialogCancel>
                        <Button type="button" variant="destructive" disabled={busy || !canManage}
                            onClick={handleConfirmDelete} className="h-11 rounded-full">
                            {remove.isPending && <Loader2 className="size-4 motion-safe:animate-spin"/>}
                            {remove.isPending ? "Deleting..." : "Delete comment"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
