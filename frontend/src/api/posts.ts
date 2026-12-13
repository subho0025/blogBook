import type { CreatePostInput, Post } from "@/types/post";
import {api} from "./client";

export async function getPosts(): Promise<Post[]>{
    const response = await api.get<Post[]>("/posts");
    return response.data;
}

export async function createPost(input: CreatePostInput) : Promise<Post>{
    const response = await api.post<Post>("/posts", input);
    return response.data;
}