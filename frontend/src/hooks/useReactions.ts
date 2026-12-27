import { useMutation, useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
import { useRecoverSession } from "./useProfiles";
import { setReaction, removeReaction } from "@/api/posts";
import type { Post, Reaction } from "@/types/post";

type Choice = Reaction | null;

function patchReaction(client: QueryClient, key: QueryKey, id: string, next: Choice, expected?: Choice){
    
    const state = client.getQueryState<Post | Post[]>(key);
    if(!state?.data) return;

    const rows = Array.isArray(state.data) ? state.data : [state.data];
    const index = rows.findIndex(post=>post.id === id);

    if(index === -1) return;

    const post = rows[index];
    const previous = post.viewerReaction;

    if(previous === next) return;
    if(expected !== undefined && previous !== expected) return;

    const delta = (type: Reaction)=>
        Number(next === type) - Number(previous === type);

    const updated = {
        ...post,
        viewerReaction: next,
        likeCount: post.likeCount + delta("like"),
        dislikeCount: post.dislikeCount + delta("dislike")
    };

    const result = Array.isArray(state.data)
        ? rows.with(index, updated)
        : updated;

    client.setQueryData(key, result, {
        updatedAt: state.dataUpdatedAt
    });

    if(state.isInvalidated){
        void client.invalidateQueries({queryKey: key, exact: true, refetchType: "none"});
    }
    return previous;
}

export function useReaction(post: Post){

    const client = useQueryClient();
    const recover = useRecoverSession();

    const {id, viewerId, viewerReaction, authorUsername} = post;
    const mutationKey = ["reaction", id, viewerId];

    const mutation = useMutation({
        mutationKey,
        retry: false,

        mutationFn: (next: Choice)=>{
            if(!viewerId) throw new Error("Sign in to react.");
            const input = {postId: id, expectedUserId: viewerId};
            return next === null
                ? removeReaction(input)
                : setReaction({...input, reaction: next});
        },

        onMutate: async(next)=>{
            const keys: QueryKey[] = [
                ["posts", "feed", {viewerId}],
                ["posts", "detail", id.toLowerCase(), {viewerId}]
            ];
            if(authorUsername){
                keys.push(["profiles", "posts", authorUsername, {viewerId}]);
            }
            await Promise.all(keys.map(queryKey=>
                client.cancelQueries({
                    queryKey,
                    exact: true,
                    predicate: query=>query.state.data !== undefined
                })
            ));
            const cache = client.getQueryCache();
            const changes = keys.map(key=>({
                key,
                originalKey: cache.find({queryKey: key, exact: true})?.queryKey,
                previous: patchReaction(client, key, id, next)
            }));

            // Local patches preserve updatedAt. A GET or full post save supersedes our rollback.
            const replaced = new Set<QueryKey>();
            const stop = cache.subscribe(event=>{
                if(event.type === "updated" && event.action.type === "success" &&
                    (!event.action.manual || event.action.dataUpdatedAt === undefined)){
                    const key = event.query.queryKey;
                    if(changes.some(change=>change.originalKey === key)) replaced.add(key);
                }
            });
            return {changes, replaced, stop};
        },

        onSuccess: async(_data, next, {changes})=>{
            await Promise.all(changes.map(async({key})=>{
                const filters = {queryKey: key, exact: true};
                const query = client.getQueryCache().find(filters);
                if(!query) return;

                // A newly opened page needs its complete response before we can patch it.
                if(query.state.data === undefined){
                    await query.promise?.catch(()=>undefined);
                }else{
                    await client.cancelQueries(filters);
                }
                patchReaction(client, key, id, next);
            }));
        },

        onError: (error, next, context)=>{
            for(const {key, originalKey, previous} of context?.changes ?? []){
                if(previous === undefined || !originalKey) continue;

                const filters = {queryKey: key, exact: true};
                if(client.getQueryCache().find(filters)?.queryKey !== originalKey) continue;
                if(context?.replaced.has(originalKey)){
                    void client.invalidateQueries(filters);
                }else{
                    patchReaction(client, key, id, previous, next);
                }
            }
            return recover(error);
        },

        onSettled: (_data, _error, _next, context)=>context?.stop()
    });

    function react(choice: Reaction){
        if(!viewerId || client.isMutating({mutationKey})) return;
        mutation.mutate(viewerReaction === choice ? null : choice);
    }

    return {
        react,
        isPending: mutation.isPending,
        isError: mutation.isError
    };
}