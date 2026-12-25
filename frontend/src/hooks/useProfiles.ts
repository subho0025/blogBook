import { createProfile, followUser, getFollowers, getFollowing, getMyProfile, getProfile, getProfilePosts, unfollowUser, updateProfile } from "@/api/profiles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useMyProfile(userId?: string){
    return useQuery({
        queryKey: ["profiles", "me", userId],
        queryFn: getMyProfile,
        enabled: !!userId,
        retry: false
    });
}

export function useProfile(username: string, viewerId: string | null | undefined){
    return useQuery({
        queryKey: ["profiles", "public", username, {viewerId}],
        queryFn: ()=> getProfile(username),
        enabled: !!username && viewerId!==undefined,
        retry: false
    });
}

export function useProfilePosts(username: string){
    return useQuery({
        queryKey: ["profiles", "posts", username],
        queryFn: ()=> getProfilePosts(username),
        enabled: !!username
    });
}

export function useFollowers(username: string, open: boolean){
    return useQuery({
        queryKey: ["profiles", "followers", username],
        queryFn: ()=> getFollowers(username),
        enabled: !!username && open
    });
}

export function useFollowing(username: string, open: boolean){
    return useQuery({
        queryKey: ["profiles", "following", username],
        queryFn: ()=> getFollowing(username),
        enabled: !!username && open
    });
}

export function useCreateProfile(){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createProfile,
        onSuccess: ()=>Promise.all([
            queryClient.invalidateQueries({queryKey: ["profiles"]}),
            queryClient.invalidateQueries({queryKey: ["posts"]})
        ])
    });
}

export function useUpdateProfile(){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateProfile,
        onSuccess: ()=>queryClient.invalidateQueries({
            queryKey: ["profiles"]
        })
    });
}

export function useFollowUser(){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: followUser,
        onSuccess: ()=> queryClient.invalidateQueries({
            queryKey: ["profiles"]
        })
    });
}

export function useUnfollowUser(){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: unfollowUser,
        onSuccess: ()=> queryClient.invalidateQueries({
            queryKey: ["profiles"]
        })
    });
}

