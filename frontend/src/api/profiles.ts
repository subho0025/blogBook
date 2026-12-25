import type { SavedProfile, CreateProfileInput, MyProfile, UpdateProfileInput, Profile, ProfileSummary, FollowInput } from "@/types/profile";
import { api } from "./client";
import type { Post } from "@/types/post";

export async function getMyProfile() : Promise<MyProfile>{
    const response = await api.get<MyProfile>("/profiles/@me");
    return response.data;
}

export async function createProfile(input: CreateProfileInput) : Promise<SavedProfile>{
    const response = await api.post<SavedProfile>("/profiles", input);
    return response.data;
}

export async function updateProfile(input: UpdateProfileInput) : Promise<SavedProfile>{
    const response = await api.patch<SavedProfile>("/profiles/@me", input);
    return response.data;
}

type ViewedProfile = Profile & {viewerId: string | null};

export async function getProfile(username: string) : Promise<ViewedProfile>{
    const response = await api.get<ViewedProfile>(`/profiles/${encodeURIComponent(username)}`);
    return response.data;
}

export async function getProfilePosts(username: string) : Promise<Post[]>{
    const response = await api.get<Post[]>(`/profiles/${encodeURIComponent(username)}/posts`);
    return response.data;
}

export async function getFollowers(username: string) : Promise<ProfileSummary[]>{
    const response = await api.get<ProfileSummary[]>(`/profiles/${encodeURIComponent(username)}/followers`);
    return response.data;
}

export async function getFollowing(username: string) : Promise<ProfileSummary[]>{
    const response = await api.get<ProfileSummary[]>(`/profiles/${encodeURIComponent(username)}/following`);
    return response.data;
}

export async function followUser(input: FollowInput): Promise<void>{
    const {username, expectedUserId} = input;

    await api.put<void>(
        `/profiles/${encodeURIComponent(username)}/follow`,
        {expectedUserId}
    );
}

export async function unfollowUser(input: FollowInput): Promise<void>{
    const {username, expectedUserId} = input;

    await api.delete<void>(
        `/profiles/${encodeURIComponent(username)}/follow`,
        {data: {expectedUserId}}
    );
}