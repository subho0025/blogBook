export interface Post{
    id: string;
    content: string;
    createdAt: string;
}

export interface CreatePostInput {
    content: string;
}