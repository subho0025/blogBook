import { useMutation, useQueryClient, type QueryClient, type QueryKey } from "@tanstack/react-query";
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

    return previous;
}

export function useReaction(post: Post){

    const client = useQueryClient();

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
            return keys.map(key=>({
                key,
                previous: patchReaction(client, key, id, next)
            }));
        },

        onError: (_error, next, changes)=>{
            for(const {key, previous} of changes ?? []){
                if(previous !== undefined){
                    patchReaction(client, key, id, previous, next);
                }
            }
        }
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