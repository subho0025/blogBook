import { useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
import { createComment, deleteComment, getComments, updateComment } from "@/api/comments";
import type { Comment, CreateCommentInput } from "@/types/comment";
import type { Post } from "@/types/post";
import type { MyProfile } from "@/types/profile";

export type CommentRow = Comment & { pending?: boolean };
type Target = { comment: Comment; expectedUserId: string };

function thread(postId: string, parentId?: string | null){
    return ["comments", postId.toLowerCase(), parentId?.toLowerCase() ?? null] as const;
}

export function useComments(postId: string, parentId?: string, enabled = true){
    return useQuery<CommentRow[]>({
        queryKey: thread(postId, parentId),
        queryFn: ()=>getComments(postId, parentId),
        enabled: !!postId && enabled,
        staleTime: 60_000,
        retry: false
    });
}

// A partial update shouldn't make the rest of a cached list look freshly fetched.
function patch<T>(client: QueryClient, key: QueryKey, change: (data: T)=>T){
    const state = client.getQueryState<T>(key);
    if(state?.data === undefined) return false;

    const next = change(state.data);
    if(next === state.data) return false;

    client.setQueryData(key, next, {updatedAt: state.dataUpdatedAt});
    if(state.isInvalidated){
        void client.invalidateQueries({queryKey: key, exact: true, refetchType: "none"});
    }
    return true;
}

// Only cancel background reads. An initial load must still bring in the full list.
function cancelRead(client: QueryClient, key: QueryKey){
    return client.cancelQueries({
        queryKey: key, exact: true,
        predicate: query=>query.state.data !== undefined
    });
}

async function changeCounts(client: QueryClient, postId: string, delta: 1 | -1, parentId?: string | null){
    const postQueries = ()=>client.getQueryCache().findAll({
        predicate: ({queryKey: [group, page, id]})=>
            (group === "posts" && (page === "feed" || (page === "detail" && id === postId))) ||
            (group === "profiles" && page === "posts")
    });
    const containsPost = (data: unknown)=>Array.isArray(data)
        ? data.some(post=>post.id === postId)
        : (data as Post | undefined)?.id === postId;

    const keys = postQueries().filter(query=>containsPost(query.state.data))
        .map(query=>query.queryKey);

    // A nested parent lives in its own parent's list.
    const parent = parentId && client.getQueriesData<CommentRow[]>({queryKey: ["comments", postId]})
        .find(([, rows])=>rows?.some(row=>row.id === parentId));

    await Promise.all([
        ...keys.map(key=>cancelRead(client, key)),
        parent && cancelRead(client, parent[0])
    ]);

    const undo = new Map<QueryKey, ()=>void>();
    for(const key of keys){
        const adjust = (amount: number)=>patch<Post | Post[]>(client, key, data=>{
            const rows = Array.isArray(data) ? data : [data];
            const index = rows.findIndex(post=>post.id === postId);
            const post = rows[index];
            if(!post || !Number.isFinite(post.commentCount) || post.commentCount + amount < 0) return data;

            const updated = {...post, commentCount: post.commentCount + amount};
            return Array.isArray(data) ? rows.with(index, updated) : updated;
        });

        if(adjust(delta)) undo.set(key, ()=>adjust(-delta));
    }

    if(parent){
        const [key] = parent;
        const adjust = (amount: number)=>patch<CommentRow[]>(client, key, rows=>
            rows.map(row=>row.id === parentId
                ? {...row, replyCount: Math.max(0, row.replyCount + amount)}
                : row)
        );
        adjust(1);
        undo.set(key, ()=>adjust(-1));
    }

    // GETs and full post saves replace our counts. Local patches preserve updatedAt.
    const stop = client.getQueryCache().subscribe(event=>{
        if(event.type === "removed" ||
            (event.type === "updated" && event.action.type === "success" &&
                (!event.action.manual || event.action.dataUpdatedAt === undefined))){
            undo.delete(event.query.queryKey);
        }
    });

    async function reconcile(){
        // Only refresh a count if a server response replaced or missed our patch.
        async function refresh(key: QueryKey){
            await cancelRead(client, key);
            if(!undo.has(key)){
                await client.invalidateQueries({queryKey: key, exact: true});
            }
        }

        const updates = postQueries().map(async query=>{
            if(query.state.data === undefined && query.state.fetchStatus === "fetching"){
                // A page opened during the write still needs its initial rows.
                await query.promise?.catch(()=>undefined);
            }
            if(containsPost(query.state.data)) await refresh(query.queryKey);
        });
        if(parent) updates.push(refresh(parent[0]));
        await Promise.all(updates);
    }

    return {
        reconcile,
        rollback: ()=>undo.forEach(restore=>restore()),
        stop
    };
}

export function useCreateComment(){
    const client = useQueryClient();

    return useMutation({
        mutationFn: createComment,
        retry: false,

        onMutate: async({postId, parentId, content, expectedUserId}: CreateCommentInput)=>{
            if(parentId?.startsWith("temp:")) throw new Error("Wait for the comment to save.");

            const id = postId.toLowerCase();
            const key = thread(id, parentId);
            const profile = client.getQueryData<MyProfile>(["profiles", "me", expectedUserId]);
            const now = new Date().toISOString();
            const draft: CommentRow = {
                id: "temp:" + crypto.randomUUID(), postId: id, parentId: parentId ?? null,
                content: content.trim(), replyCount: 0, pending: true,
                authorId: expectedUserId, authorName: profile?.name ?? null,
                authorUsername: profile?.username ?? null,
                createdAt: now, updatedAt: now, deletedAt: null
            };

            const [counts] = await Promise.all([
                changeCounts(client, id, 1, key[2]),
                cancelRead(client, key)
            ]);

            patch<CommentRow[]>(client, key, rows=>parentId ? [...rows, draft] : [draft, ...rows]);
            return {key, draft, counts};
        },

        onError: (_error, _input, context)=>{
            if(!context) return;
            const {key, draft, counts} = context;
            patch<CommentRow[]>(client, key, rows=>rows.filter(row=>row.id !== draft.id));
            counts.rollback();
        },

        onSettled: (_data, _error, _input, context)=>context?.counts.stop(),

        onSuccess: async(saved, _input, {key, draft, counts})=>{
            const reconciled = counts.reconcile();
            const query = client.getQueryCache().find({queryKey: key, exact: true});
            if(query?.state.data === undefined){
                // If the user just opened this thread, let the first GET finish.
                await query?.promise?.catch(()=>undefined);
            }else{
                await cancelRead(client, key);
            }

            patch<CommentRow[]>(client, key, rows=>{
                const rest = rows.filter(row=>row.id !== draft.id);
                if(rest.some(row=>row.id === saved.id)) return rest;

                const comment = {
                    ...saved,
                    authorName: saved.authorName === undefined ? draft.authorName : saved.authorName,
                    authorUsername: saved.authorUsername === undefined ? draft.authorUsername : saved.authorUsername
                };
                const direction = saved.parentId ? 1 : -1;
                return [...rest, comment].sort((a,b)=>direction * (
                    Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id)
                ));
            });
            await reconciled;
        }
    });
}

async function beginChange(client: QueryClient, comment: Comment, fields: Partial<Comment>){
    const key = thread(comment.postId, comment.parentId);
    await cancelRead(client, key);

    const previous = client.getQueryData<CommentRow[]>(key)?.find(row=>row.id === comment.id);
    if(!previous || previous.deletedAt || previous.pending){
        throw new Error("This comment is unavailable or already being changed.");
    }

    function replace(next: CommentRow, rollback = false){
        patch<CommentRow[]>(client, key, rows=>rows.map(row=>{
            if(row.id !== comment.id || (rollback && !row.pending)) return row;
            if(row.deletedAt && !row.pending) return row;
            return {...next, replyCount: row.replyCount};
        }));
    }

    const optimistic = {...previous, ...fields};
    replace({...optimistic, pending: true});
    return {
        rollback: ()=>replace(previous, true),
        commit: async(saved: Comment = optimistic)=>{
            await cancelRead(client, key);
            replace({...optimistic, ...saved});
        }
    };
}

export function useUpdateComment(){
    const client = useQueryClient();

    return useMutation({
        retry: false,
        mutationFn: ({comment, content, expectedUserId}: Target & {content: string})=>
            updateComment({commentId: comment.id, content, expectedUserId}),

        onMutate: ({comment, content})=>beginChange(client, comment, {
            content: content.trim(), updatedAt: new Date().toISOString()
        }),
        onSuccess: (saved, _input, context)=>context.commit(saved),
        onError: (_error, _input, context)=>context?.rollback()
    });
}

export function useDeleteComment(){
    const client = useQueryClient();

    return useMutation({
        retry: false,
        mutationFn: ({comment, expectedUserId}: Target)=>
            deleteComment({commentId: comment.id, expectedUserId}),

        onMutate: async({comment})=>{
            const change = await beginChange(client, comment, {
                deletedAt: new Date().toISOString(), content: "[deleted]",
                authorId: null, authorName: null, authorUsername: null
            });
            // The placeholder still occupies a slot in its parent's reply list.
            const counts = await changeCounts(client, comment.postId, -1);
            return {change, counts};
        },
        onSuccess: async(_data, _input, context)=>{
            await Promise.all([context.change.commit(), context.counts.reconcile()]);
        },
        onError: (_error, _input, context)=>{
            context?.change.rollback();
            context?.counts.rollback();
        },
        onSettled: (_data, _error, _input, context)=>context?.counts.stop()
    });
}
