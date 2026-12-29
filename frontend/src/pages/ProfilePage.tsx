import { EditProfile } from "@/components/EditProfile";
import { FollowList } from "@/components/FollowList";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { useFollowUser, useProfile, useProfilePosts, useUnfollowUser } from "@/hooks/useProfiles";
import { isAxiosError } from "axios";
import { ArrowLeft, CalendarDays, CircleAlert, FileText, Loader2, LogIn, RefreshCw, UserMinus, UserPlus, UserRoundX } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BackButton } from "@/components/BackButton";

interface ProfilePageProps{
    viewerId: string | null;
}

export function ProfilePage({viewerId}: ProfilePageProps){

    const {username=""} = useParams();

    const profile = useProfile(username, viewerId);
    const posts = useProfilePosts(profile.data?.username ?? "", viewerId);

    const follow = useFollowUser();
    const unfollow = useUnfollowUser();

    const navigate = useNavigate();

const pageClassName = "mx-auto w-full min-w-0 max-w-2xl space-y-5 px-3 py-4 sm:px-6 sm:py-6";
    const stateCardClassName = "flex flex-col items-center gap-4 rounded-2xl border border-border/60 bg-card px-4 py-12 text-center shadow-sm sm:p-12";

    if(profile.isPending){
        return (
            <div className={pageClassName} role="status">
                <span className="sr-only">Loading profile...</span>

                <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">

                    {/* Back button skeleton */}
                    <div className="h-9 w-32 rounded-full bg-muted" />

                    {/* Profile skeleton */}
                    <div className="space-y-5 rounded-2xl border border-border/60 bg-card p-4 sm:p-6">

                        <div className="flex items-center gap-4">
                            <div className="size-14 shrink-0 rounded-full bg-muted sm:size-16" />

                            <div className="flex-1 space-y-2">
                                <div className="h-6 w-1/2 rounded-md bg-muted" />
                                <div className="h-4 w-1/3 rounded-md bg-muted" />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 border-t pt-4">
                            {[1, 2, 3].map(item=>(
                                <div key={item} className="flex flex-col items-center gap-2">
                                    <div className="h-5 w-8 rounded-md bg-muted" />
                                    <div className="h-3 w-full max-w-16 rounded-md bg-muted" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Post skeletons */}
                    {[1, 2].map(item=>(
                        <div key={item} className="space-y-4 rounded-2xl border border-border/60 bg-card p-5">

                            <div className="flex items-center gap-3">
                                <div className="size-10 rounded-full bg-muted" />

                                <div className="flex-1 space-y-2">
                                    <div className="h-4 w-28 rounded-md bg-muted" />
                                    <div className="h-3 w-24 rounded-md bg-muted" />
                                </div>
                            </div>

                            <div className="h-4 w-full rounded-md bg-muted" />
                            <div className="h-4 w-3/4 rounded-md bg-muted" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    const status = isAxiosError(profile.error)
        ? profile.error.response?.status
        : undefined;

    if(status === 400 || status === 404){
        return (
            <div className={pageClassName}>
                <div className={stateCardClassName}>

                    <div className="rounded-full bg-muted p-4">
                        <UserRoundX className="size-8 text-muted-foreground" />
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-xl font-semibold">
                            Profile not found
                        </h1>

                        <p className="text-sm text-muted-foreground">
                            This profile does not exist or is unavailable.
                        </p>
                    </div>

                    <Button variant="outline" onClick={()=>navigate("/")}>
                        <ArrowLeft className="size-4" />
                        Back to feed
                    </Button>

                </div>
            </div>
        );
    }

    if(!profile.data){
        return (
            <div className={pageClassName}>
                <div role="alert" className={stateCardClassName}>

                    <div className="rounded-full bg-destructive/10 p-4">
                        <CircleAlert className="size-8 text-destructive" />
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-xl font-semibold">
                            Couldn't load profile
                        </h1>

                        <p className="text-sm text-muted-foreground">
                            Something went wrong. Please try again.
                        </p>
                    </div>

                    <div className="flex w-full flex-col gap-2
                        sm:w-auto sm:flex-row">

                        <Button
                            onClick={()=>profile.refetch()}
                            disabled={profile.isFetching}
                        >
                            <RefreshCw className="size-4" />
                            Retry
                        </Button>

                        <Button variant="outline" onClick={()=>navigate("/")}>
                            <ArrowLeft className="size-4" />
                            Back to feed
                        </Button>

                    </div>
                </div>
            </div>
        );
    }

    const data = profile.data;

    const isOwner = (data.userId===viewerId);
    const isGuest = !viewerId;

    const isBusy =
        (follow.isPending && follow.variables.username === data.username
            && follow.variables.expectedUserId === viewerId) ||
        (unfollow.isPending && unfollow.variables.username === data.username
            && unfollow.variables.expectedUserId === viewerId);

    const mutation = data.isFollowing ? unfollow : follow;
    const followError = mutation.isError
        && mutation.variables?.username === data.username
        && mutation.variables?.expectedUserId === viewerId;

    const needsProfile = followError && isAxiosError(mutation.error)
        && mutation.error.response?.status === 403
        && mutation.error.response.data?.code === "PROFILE_REQUIRED";

    function handleFollow(){
        if(isBusy || !viewerId || isOwner || profile.isRefetchError || needsProfile) return;

        const input = {
            username: data.username,
            expectedUserId: viewerId
        };

        if(data.isFollowing){
            unfollow.mutate(input);
        }else{
            follow.mutate(input);
        }
    }

    return (
        <div className={pageClassName}>
                <BackButton />

                <section className="space-y-5 rounded-2xl border border-border/60 bg-card p-4 shadow-sm sm:p-6">
                    <div className="flex items-center gap-3 sm:gap-4">
                        
                        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary ring-1 ring-primary/20 sm:size-16 sm:text-2xl">
                            {data.name.trim().charAt(0).toUpperCase() || "?"}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <h1 className="wrap-anywhere text-xl font-bold tracking-tight sm:text-2xl">
                                {data.name}
                            </h1>

                            <p className="wrap-anywhere text-sm text-muted-foreground">
                                @{data.username}
                            </p>
                        </div>

                    </div>

                    {data.bio && (
                        <p className="whitespace-pre-wrap wrap-anywhere text-base leading-7">
                            {data.bio}
                        </p>
                    )}

                    {profile.isRefetchError && (
                        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-3 text-sm">
                            <span>Couldn't refresh this profile. Follow status and counts may be outdated.</span>
                            <Button variant="outline" size="sm" disabled={profile.isFetching}
                                onClick={()=>profile.refetch()}>
                                Retry
                            </Button>
                        </div>
                    )}
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">

                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <CalendarDays className="size-4" aria-hidden="true"/>

                            <time dateTime={data.createdAt}>
                                Joined {new Date(data.createdAt).toLocaleDateString("en-IN", {
                                    month: "long",
                                    year: "numeric"
                                })}
                            </time>
                        </div>

                        {isOwner ? (
                            <EditProfile currentBio={data.bio} userId={data.userId} />
                        ) : isGuest ? (
                            <Button
                                variant="outline"
                                className="w-full rounded-full px-5 sm:w-auto h-11"
                                onClick={()=>navigate("/login")}
                            >
                                <LogIn className="size-4" />
                                Log in to follow
                            </Button>
                        ) : needsProfile ? (
                            <div role="status" className="flex flex-wrap items-center gap-3 text-sm">
                                Create your profile before following anyone.
                                <Link to="/" className="font-medium text-primary underline underline-offset-4">
                                    Create profile
                                </Link>
                            </div>
                        ) : (
                            <Button
                                variant={data.isFollowing ? "outline" : "default"}
                                className="w-full rounded-full px-5 sm:w-auto sm:min-w-32 h-11" 
                                disabled={isBusy || profile.isRefetchError}
                                onClick={handleFollow}
                            >
                                {isBusy ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : data.isFollowing ? (
                                    <UserMinus className="size-4" />
                                ) : (
                                    <UserPlus className="size-4" />
                                )}

                                {isBusy ? "Updating..." : data.isFollowing ? "Unfollow" : "Follow"}
                            </Button>
                        )}

                        {!isGuest && !isOwner && !isBusy && followError && !needsProfile && (
                            <div role="alert" className="flex items-center gap-2 text-sm text-destructive">
                                <CircleAlert className="size-4 shrink-0" />
                                Couldn't update follow status. Please try again.
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-border border-t border-border/60 pt-4">

                        <div className="flex min-w-0 flex-col items-center gap-1 justify-center px-1 py-2">
                            <strong className="text-lg tabular-nums">
                                {data.postCount}
                            </strong>
                            <span className="text-xs text-muted-foreground sm:text-sm">
                                Posts
                            </span>
                        </div>

                        <FollowList
                            username={data.username}
                            type="followers"
                            count={data.followerCount}
                        />

                        <FollowList
                            username={data.username}
                            type="following"
                            count={data.followingCount}
                        />

                    </div>

                </section>

                <section className="min-w-0 space-y-4">

                    <h2 className="px-1 text-lg font-semibold">Posts</h2>
                    {posts.isPending && (
                        <div role="status" className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                            <Loader2 className="size-4 animate-spin" />
                            Loading posts...
                        </div>
                    )}

                    {posts.isLoadingError && (
                        <div role="alert" className="space-y-3 rounded-2xl border border-border/60 bg-card p-6 text-center">
                            <p className="text-sm text-muted-foreground">
                                Couldn't load posts.
                            </p>
                            <Button variant="outline" onClick={()=>posts.refetch()}>
                                Retry
                            </Button>
                        </div>
                    )}

                    {posts.isRefetchError && (
                        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/50 p-3">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <CircleAlert className="size-4 shrink-0" />
                                Couldn't refresh posts.
                            </div>

                            <Button variant="outline" size="sm" disabled={posts.isFetching}
                                onClick={()=>posts.refetch()}
                            >
                                Retry
                            </Button>
                        </div>
                    )}

                    {posts.data?.length===0 && (
                        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-10 text-center">

                            <FileText className="size-8 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                {isOwner
                                    ? "You haven't published any posts yet."
                                    : "No posts yet."}
                            </p>

                            {isOwner && (
                                <Link
                                    to="/write"
                                    className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                                >
                                    Write your first post
                                </Link>
                            )}
                        </div>
                    )}

                    {posts.data?.map(post=>(
                        <PostCard key={post.id} post={post} clickable={true} />
                    ))}

                </section>
        </div>
    )
}