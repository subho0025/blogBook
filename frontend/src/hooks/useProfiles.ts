import { createContext, useContext } from "react";
import { isAxiosError } from "axios";
import { useMutation, useQuery, useQueryClient, type QueryClient, type QueryFilters } from "@tanstack/react-query";
import { createProfile, followUser, getFollowers, getFollowing, getMyProfile, getProfile, getProfilePosts, unfollowUser, updateProfile } from "@/api/profiles";
import type { FollowInput, MyProfile, Profile, ProfileSummary } from "@/types/profile";
import type { Post } from "@/types/post";

export const ProfileSessionContext = createContext<()=>Promise<void>>(async()=>undefined);
const staleTime = 30_000;

class AccountChanged extends Error {}

export function isSessionError(error: unknown){
    if(error instanceof AccountChanged) return true;
    if(!isAxiosError(error)) return false;
    const response = error.response;
    return response?.status === 401 ||
        (response?.status === 409 && response.data?.code === "ACCOUNT_CHANGED");
}

export function useRecoverSession(){
    const refreshSession = useContext(ProfileSessionContext);
    return (error: unknown)=>{
        return isSessionError(error) ? refreshSession() : undefined;
    };
}

export function useCheckViewer(viewerId: string | null | undefined){
    const recover = useRecoverSession();

    return (result: {viewerId: string | null})=>{
        if(result.viewerId !== viewerId){
            const error = new AccountChanged();
            void recover(error);
            throw error;
        }
    };
}

export function useMyProfile(userId?: string){
    const recover = useRecoverSession();
    return useQuery({
        queryKey: ["profiles", "me", userId],
        queryFn: async()=>{
            try {
                const profile = await getMyProfile();
                if(profile.userId !== userId) throw new AccountChanged();
                return profile;
            } catch(error){
                // A switched account without a profile returns a 404, not a profile.
                const response = isAxiosError(error) ? error.response : undefined;
                const failure = response?.status === 404 && response.data?.userId
                    && response.data.userId !== userId ? new AccountChanged() : error;
                void recover(failure);
                throw failure;
            }
        },
        enabled: !!userId,
        staleTime,
        retry: false
    });
}

export function useProfile(rawUsername: string, viewerId: string | null | undefined){
    const checkViewer = useCheckViewer(viewerId);
    // Send whitespace-only paths to the validator so they still render "not found".
    const username = rawUsername.trim() || rawUsername;
    return useQuery({
        queryKey: ["profiles", "public", username, {viewerId}],
        queryFn: async()=>{
            const profile = await getProfile(username);
            checkViewer(profile);
            return profile;
        },
        enabled: !!username && viewerId!==undefined,
        staleTime,
        retry: false
    });
}

export function useProfilePosts(username: string, viewerId: string | null | undefined){

    const checkViewer = useCheckViewer(viewerId);

    return useQuery({
        queryKey: ["profiles", "posts", username, {viewerId}],
        queryFn: async()=>{
            const posts = await getProfilePosts(username);
            posts.forEach(checkViewer);
            return posts;
        },
        enabled: !!username && viewerId !== undefined,
        staleTime,
        retry: false
    });
}

export function useFollowers(username: string, open: boolean){
    return useQuery({
        queryKey: ["profiles", "followers", username],
        queryFn: ()=>getFollowers(username),
        enabled: !!username && open,
        staleTime,
        retry: false
    });
}

export function useFollowing(username: string, open: boolean){
    return useQuery({
        queryKey: ["profiles", "following", username],
        queryFn: ()=>getFollowing(username),
        enabled: !!username && open,
        staleTime,
        retry: false
    });
}

// Changing one field does not refresh the rest of the cached response.
function patchCached<T>(client: QueryClient, filters: QueryFilters, update: (data: T)=>T | undefined){
    for(const [key, data] of client.getQueriesData<T>(filters)){
        if(data === undefined) continue;
        const next = update(data);
        if(next === undefined || next === data) continue;

        const state = client.getQueryState(key);
        client.setQueryData<T>(key, next, {updatedAt: state?.dataUpdatedAt});
        if(state?.isInvalidated){
            void client.invalidateQueries({queryKey: key, exact: true, refetchType: "none"});
        }
    }
}

export function useCreateProfile(){
    const client = useQueryClient();
    const recover = useRecoverSession();

    return useMutation({
        mutationFn: createProfile,
        retry: false,
        onError: recover,
        onSuccess: async({userId, username})=>{
            // Older posts may have been created before this author chose a username.
            const linkAuthor = (post: Post)=>post.authorId === userId
                ? {...post, authorUsername: username} : post;
            patchCached<Post[]>(client, {queryKey: ["posts", "feed"]},
                posts=>posts?.some(post=>post.authorId === userId)
                    ? posts.map(linkAuthor) : undefined
            );

            patchCached<Post>(client, {queryKey: ["posts", "detail"]},
                post=>post?.authorId === userId ? linkAuthor(post) : undefined
            );

            await Promise.all([
                client.invalidateQueries({queryKey: ["profiles", "me", userId], exact: true}),
                client.invalidateQueries({queryKey: ["profiles", "public", username]})
            ]);
        }
    });
}

export function useUpdateProfile(){
    const client = useQueryClient();
    const recover = useRecoverSession();

    return useMutation({
        mutationFn: updateProfile,
        retry: false,
        onError: recover,
        onSuccess: async({userId, username, bio})=>{
            const me = {queryKey: ["profiles", "me", userId], exact: true};
            const profile = {queryKey: ["profiles", "public", username]};
            // An older read must not overwrite the saved bio.
            await Promise.all([
                client.cancelQueries(me),
                client.cancelQueries({...profile, predicate: q=>q.state.data !== undefined})
            ]);
            if(client.getQueryData(me.queryKey) === undefined){
                // Restart only an active initial read. A saved bio is not a complete MyProfile.
                void client.refetchQueries({...me, type: "active"});
            }else{
                patchCached<MyProfile>(client, me, old=>({...old, bio}));
            }
            patchCached<Profile>(client, profile, old=>old?.userId === userId ? {...old, bio} : undefined);
            patchCached<ProfileSummary[]>(client, {
                queryKey: ["profiles"],
                predicate: q=>q.queryKey[1] === "followers" || q.queryKey[1] === "following"
            }, rows=>rows?.some(row=>row.userId === userId)
                ? rows.map(row=>row.userId === userId ? {...row, bio} : row)
                : undefined);
        }
    });
}

async function refreshFollow(client: QueryClient, {username, expectedUserId}: FollowInput){
    const me = ["profiles", "me", expectedUserId];
    const actor = client.getQueryData<MyProfile>(me)?.username ??
        client.getQueriesData<Profile>({queryKey: ["profiles", "public"]})
            .find(([, data])=>data?.userId === expectedUserId)?.[1]?.username;
    // The navbar only needs identity. Refresh its counts on the next read.
    const updates = [
        client.invalidateQueries({queryKey: me, exact: true, refetchType: "none"}),
        client.invalidateQueries({queryKey: ["profiles", "public", username]}),
        client.invalidateQueries({queryKey: ["profiles", "followers", username], exact: true})
    ];
    if(actor){
        updates.push(
            client.invalidateQueries({queryKey: ["profiles", "public", actor]}),
            client.invalidateQueries({queryKey: ["profiles", "following", actor], exact: true})
        );
    }else{
        // Only if both sources of the actor's username are absent. No immediate reads.
        updates.push(client.invalidateQueries({queryKey: ["profiles", "following"], refetchType: "none"}));
    }
    await Promise.all(updates);
}

function useFollowMutation(mutationFn: typeof followUser){
    const client = useQueryClient();
    const recover = useRecoverSession();

    return useMutation({
        mutationFn,
        retry: false,
        onError: (error, input)=>{
            // requireProfile can reject the new account before the route runs.
            if(isAxiosError(error) && error.response?.data?.code === "PROFILE_REQUIRED"){
                const key = ["profiles", "me", input.expectedUserId];
                if(client.getQueryData(key)){
                    client.removeQueries({queryKey: key, exact: true});
                    return recover(new AccountChanged());
                }
                return;
            }
            return recover(error);
        },
        onSuccess: (_, input)=>refreshFollow(client, input)
    });
}

export function useFollowUser(){
    return useFollowMutation(followUser);
}

export function useUnfollowUser(){
    return useFollowMutation(unfollowUser);
}
