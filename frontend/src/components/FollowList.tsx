import { useFollowers, useFollowing } from "@/hooks/useProfiles";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Button } from "./ui/button";
import { Loader2, Users } from "lucide-react";
import { Link } from "react-router-dom";

interface FollowListProps {
    username: string;
    type: "followers" | "following";
    count: number;
}

export function FollowList({username, type, count}: FollowListProps){

    const [open, setOpen] = useState(false);

    const followers = useFollowers(username, type==="followers" && open);
    const following = useFollowing(username, type==="following" && open);

    const query = type==="followers" ? followers : following;
    const title = type==="followers" ? "Followers" : "Following";

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={
                <Button variant="ghost"
                className="h-auto w-full flex-col gap-1 rounded-lg px-1 py-2" 
                />
            }>
                <strong className="text-lg tabular-nums">{count}</strong>
                <span className="text-xs text-muted-foreground sm:text-sm">
                    {title}
                </span>
            </DialogTrigger>

            <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-2xl sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>

                    <DialogDescription className="wrap-anywhere">
                        {type==="followers"
                            ? `People who follow @${username}`
                            : `People followed by @${username}`}
                    </DialogDescription>
                </DialogHeader>

                {query.isPending && 
                    <div role="status" className="flex justify-center gap-2 py-8 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Loading...
                    </div>
                }


                {query.isLoadingError &&
                    <div role="alert" className="space-y-3 py-6 text-center">
                        <p className="text-sm text-muted-foreground">
                            Couldn't load {type}.
                        </p>

                        <Button variant="outline" onClick={()=>query.refetch()}>
                            Retry
                        </Button>
                    </div>
                }

                {query.isRefetchError &&
                    <div role="status" className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 p-3 text-sm">
                        Couldn't refresh list.

                        <Button size="sm" variant="outline" disabled={query.isFetching}
                            onClick={()=>query.refetch()}
                        >
                            Retry
                        </Button>
                    </div>
                }

                {query.data?.length===0 && (
                    <div className="flex flex-col items-center gap-3 py-8 text-muted-foreground">
                        <Users className="size-8" />
                        <p className="text-sm">
                            {type==="followers" ? "No followers yet." : "Not following anyone yet."}
                        </p>
                    </div>
                )}

                <div className="max-h-[50dvh] divide-y divide-border/60 overflow-y-auto">
                    {query.data?.map(user=>(
                        <Link
                            key={user.userId}
                            to={`/u/${encodeURIComponent(user.username)}`}
                            onClick={()=>setOpen(false)}
                            className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/50"
                        >
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                                {user.name.trim().charAt(0).toUpperCase() || "?"}
                            </div>

                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">
                                    {user.name}
                                </p>

                                <p className="truncate text-xs text-muted-foreground">
                                    @{user.username}
                                </p>
                            </div>
                        </Link>
                    ))}
                </div>

            </DialogContent>
        </Dialog>
    );
}