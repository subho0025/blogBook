export interface Post{
    id: string;
    content: string;
    createdAt: string;
    authorName: string | null;
    authorId: string | null;
    authorUsername: string | null;
}

export interface CreatePostInput {
    content: string;
    expectedAuthorId: string;
}

export interface UpdatePostInput{
    content: string;
}