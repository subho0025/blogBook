export interface Comment {
    id: string;
    postId: string;
    parentId: string | null;
    content: string;
    replyCount: number;
    authorId: string | null;
    authorName: string | null;
    authorUsername: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

export interface CreateCommentInput {
    postId: string;
    content: string;
    parentId?: string;
    expectedUserId: string;
}

export interface UpdateCommentInput {
    commentId: string;
    content: string;
    expectedUserId: string;
}

export interface DeleteCommentInput {
    commentId: string;
    expectedUserId: string;
}