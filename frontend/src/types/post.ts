export type Reaction = "like" | "dislike";

export interface Post{
    id: string;
    content: string;
    createdAt: string;
    authorName: string | null;
    authorId: string | null;
    authorUsername: string | null;
    likeCount: number;
    dislikeCount: number;
    viewerReaction: Reaction | null;
    viewerId: string | null;
    commentCount: number;
    hasImage: boolean;
}

export interface CreatePostInput {
    content: string;
    expectedAuthorId: string;
    image?: File;
}

export interface UpdatePostInput{
    content: string;
}

export interface RemoveReactionInput {
    postId: string;
    expectedUserId: string;
}

export interface SetReactionInput extends RemoveReactionInput {
    reaction: Reaction;
}