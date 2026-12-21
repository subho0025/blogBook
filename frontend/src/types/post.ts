export interface Post{
    id: string;
    content: string;
    createdAt: string;
    authorName: string | null;
}

export interface CreatePostInput {
    content: string;
    expectedAuthorId: string;
}