import type { Post } from "@/types/post";
import { useState, type SubmitEvent } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Ellipsis, Loader2, Pencil, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { useDeletePost, useUpdatePost } from "@/hooks/usePosts";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";

interface PostActionProps{
    post: Post;
}

export function PostActions({post}: PostActionProps){

    const [action, setAction] = useState<"edit"|"delete"|null>(null);

    const [content, setContent] = useState("");
    const updatePost = useUpdatePost(post.id);

    const unchanged = (content.trim()===post.content);
    const invalid = !content.trim() || unchanged || updatePost.isPending;

    const deletePost = useDeletePost(post.id);
    const navigate = useNavigate();

    function handleEdit(){
        setContent(post.content);
        updatePost.reset();
        setAction("edit");
    }

    function handleSubmit(event: SubmitEvent<HTMLFormElement>){
        event.preventDefault();

        if(invalid) return;

        updatePost.mutate({content: content.trim()},{
            onSuccess: ()=>{
                setAction(null);
            }
        });
    }

    function handleDelete(){
        deletePost.reset();
        setAction("delete");
    }

    function handleConfirmDelete(){
        if(deletePost.isPending) return;

        deletePost.mutate(undefined, {
            onSuccess: ()=>{
                setAction(null);
                navigate("/", {replace: true});
            }
        });
    }

    return(
        <>
            <DropdownMenu>
                <DropdownMenuTrigger aria-label="Post Options"
                onClick={event=>event.stopPropagation()}
                className="ml-auto flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-all duration-200 hover:bg-accent hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[popup-open]:bg-accent"
                >
                    <Ellipsis className="size-8" />
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" sideOffset={8}
                onClick={event=>event.stopPropagation()}
                className="w-48 rounded-xl border-border/70 p-1.5 bg-popover shadow-lg">
                    
                    <DropdownMenuItem onClick={handleEdit}
                        className="cursor-pointer gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                    >
                            <Pencil className="size-6 text-muted-foreground" />
                            Edit
                    </DropdownMenuItem>

                    <DropdownMenuSeparator className="my-1 bg-border/60" />

                    <DropdownMenuItem variant="destructive"
                    onClick={handleDelete}
                    className="cursor-pointer gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                    >
                        <Trash2 className="size-6" />
                        Delete
                    </DropdownMenuItem>

                </DropdownMenuContent>

            </DropdownMenu>



            <Dialog open={action==="edit"}
                onOpenChange={(open)=>{
                    if(!open && !updatePost.isPending){
                        setAction(null);
                    }
            }}>
                <DialogContent showCloseButton ={false} 
                    className="max-h-[90dvh] gap-0 overflow-y-auto rounded-2xl border-border/70 bg-card p-0 shadow-xl sm:max-w-xl">

                    <DialogHeader className="gap-1.5 px-5 pb-4 pt-5 text-left sm:px-6 sm:pt-6">
                        <DialogTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                            <Pencil className="size-5 text-primary" />
                            Edit post
                        </DialogTitle>

                        <DialogDescription>
                            Make changes to your published post.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="px-5 pb-6 sm:px-6">
                            <Textarea aria-label="Post content"
                                    value ={content} onChange={event=>setContent(event.target.value)}
                                    disabled={updatePost.isPending}
                                    placeholder="What's on your mind?"
                                    className="min-h-52 max-h-[45dvh] resize-y rounded-xl border-border/80 bg-background p-4 text-base leading-relaxed transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 sm:min-h-64" />
                        </div>

                        {updatePost.isError &&
                            <p role="alert" className="text-sm text-destructive px-5 sm:px-6">
                                Couldn't update your post. Please try again.
                            </p>
                        }

                        <DialogFooter className="mx-0 mb-0 gap-2 rounded-none border-t border-border/60 bg-muted/20 px-5 py-4 sm:px-6">
                            <Button type="button" variant="outline"
                                disabled={updatePost.isPending}
                                onClick={()=>setAction(null)}
                                className="h-10 rounded-xl px-5">
                                Cancel
                            </Button>

                            <Button type="submit" disabled={invalid}
                                className="h-10 gap-2 rounded-xl px-5 transition-all active:scale-95">
                                {updatePost.isPending && <Loader2 className="size-4 animate-spin"/>}
                                {updatePost.isPending ? "Saving..." : "Save Changes"}
                            </Button>
                        </DialogFooter>

                    </form>

                </DialogContent>
            </Dialog>

            {/* Delete confirmation dialog */}
            <AlertDialog open={action==="delete"}
                onOpenChange={(open)=>{
                    if(!open && !deletePost.isPending){
                        setAction(null);
                    }
            }}>
                <AlertDialogContent className="max-h-[90dvh] gap-0 overflow-y-auto rounded-2xl border-border/70 bg-card p-0 shadow-xl sm:max-w-md">
                    <AlertDialogHeader className="gap-3 px-5 py-6 text-left sm:px-6">
                        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
                            <Trash2 className="size-6 text-destructive" />
                        </div>
                        <AlertDialogTitle className="text-xl font-semibold tracking-tight">
                            Delete Post?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-sm leading-relaxed">
                            This will permanently delete your post. This action cannot be undone.
                        </AlertDialogDescription>

                        {deletePost.isError &&
                            <p role="alert" className="text-sm text-destructive">
                                Couldn't delete your post. Please try again. 
                            </p>
                        }
                    </AlertDialogHeader>

                    <AlertDialogFooter className="mx-0 mb-0 gap-2 rounded-none border-t border-border/60 bg-muted/20 px-5 py-4 sm:px-6">
                        <AlertDialogCancel disabled={deletePost.isPending}
                            className="h-10 rounded-xl px-5">
                            Cancel
                        </AlertDialogCancel>

                        <Button type="button" variant="destructive"
                        disabled={deletePost.isPending}
                            onClick={handleConfirmDelete}
                            className="h-10 gap-2 rounded-xl px-5 transition-transform motion-safe:active:scale-95">
                            {deletePost.isPending && 
                                <Loader2 className="size-4 animate-spin" />
                            }
                            {deletePost.isPending ? "Deleting..." : "Confirm"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );

}