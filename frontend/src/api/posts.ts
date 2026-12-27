import type { CreatePostInput, Post, RemoveReactionInput, SetReactionInput, UpdatePostInput } from "@/types/post";
import {api} from "./client";

export async function getPosts(): Promise<Post[]>{
    const response = await api.get<Post[]>("/posts");
    return response.data;
}

export async function createPost(input: CreatePostInput): Promise<Post>{
    if(!input.image){
        const response = await api.post<Post>("/posts", input);
        return response.data;
    }

    const form = new FormData();

    form.append("content", input.content);
    form.append("expectedAuthorId", input.expectedAuthorId);
    form.append("image", input.image);

    const response = await api.post<Post>("/posts", form, {
        timeout: 60000
    });
    return response.data;
}

export async function getPost(id: string): Promise<Post>{
    const response = await api.get<Post>(`/posts/${id}`);
    return response.data;
}

export function getPostImageUrl(id: string){
    return api.getUri({
        url: `/posts/${encodeURIComponent(id)}/image`
    });
}

export async function updatePost(id: string, input: UpdatePostInput) : Promise<Post>{
    const response = await api.patch<Post>(`/posts/${id}`, input);
    return response.data;
}

export async function deletePost(id: string) : Promise<void>{
    await api.delete<void>(`/posts/${id}`);
}

export async function setReaction(input: SetReactionInput) : Promise<void>{

    const {postId, expectedUserId, reaction} = input;

    await api.put<void>(
        `/posts/${encodeURIComponent(postId)}/reaction`,
        {expectedUserId, reaction}
    );
}

export async function removeReaction(input: RemoveReactionInput) : Promise<void>{

    const {postId, expectedUserId} = input;

    await api.delete<void>(
        `/posts/${encodeURIComponent(postId)}/reaction`,
        {data: {expectedUserId}}
    );
}