import type { CreatePostInput, Post, UpdatePostInput } from "@/types/post";
import {api} from "./client";

export async function getPosts(): Promise<Post[]>{
    const response = await api.get<Post[]>("/posts");
    return response.data;
}

export async function createPost(input: CreatePostInput) : Promise<Post>{
    const response = await api.post<Post>("/posts", input);
    return response.data;
}

export async function getPost(id: string): Promise<Post>{
    const response = await api.get<Post>(`/posts/${id}`);
    return response.data;
}

export async function updatePost(id: string, input: UpdatePostInput) : Promise<Post>{
    const response = await api.patch<Post>(`/posts/${id}`, input);
    return response.data;
}

export async function deletePost(id: string) : Promise<void>{
    await api.delete<void>(`/posts/${id}`);
}