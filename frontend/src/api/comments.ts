import type {Comment, CreateCommentInput, UpdateCommentInput, DeleteCommentInput} from "@/types/comment";
import { api } from "./client";

export async function getComments(postId: string, parentId?: string): Promise<Comment[]>{

    const response = await api.get<Comment[]>(`/posts/${encodeURIComponent(postId)}/comments`,
        {params: {parentId}}
    );

    return response.data;
}

export async function createComment(input: CreateCommentInput): Promise<Comment>{

    const {postId, ...body} = input;

    const response = await api.post<Comment>(`/posts/${encodeURIComponent(postId)}/comments`,
        body
    );

    return response.data;
}

export async function updateComment(input: UpdateCommentInput): Promise<Comment>{

    const {commentId, ...body} = input;

    const response = await api.patch<Comment>(`/comments/${encodeURIComponent(commentId)}`,
        body
    );

    return response.data;
}

export async function deleteComment(input: DeleteCommentInput): Promise<void>{

    const {commentId, expectedUserId} = input;

    await api.delete(`/comments/${encodeURIComponent(commentId)}`, {
        data: {expectedUserId}
    });
}