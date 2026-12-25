import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getPosts, createPost, getPost, updatePost, deletePost } from "../api/posts";
import type { Post, UpdatePostInput } from "@/types/post";

// Refresh only the author's timeline and counts. Closed views stay idle.
function refreshAuthor(client: QueryClient, post?: Post){
  if(!post) return;
  if(post.authorId){
    void client.invalidateQueries({
      queryKey: ["profiles", "me", post.authorId], exact: true, refetchType: "none"
    });
  }
  if(post.authorUsername){
    void client.invalidateQueries({queryKey: ["profiles", "public", post.authorUsername]});
    void client.invalidateQueries({queryKey: ["profiles", "posts", post.authorUsername], exact: true});
  }
}

export function usePosts() {
  return useQuery({
    queryKey: ["posts"],
    queryFn: getPosts,
    staleTime: 1000 * 60,
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPost,

    retry: false,
    onSuccess: (post)=>{
      // Let WritePage clear the draft as soon as the POST succeeds.
      refreshAuthor(queryClient, post);
      void queryClient.invalidateQueries({queryKey: ["posts"], exact: true});
    },
  });
}

export function usePost(id: string){
  return useQuery({
    queryKey: ["posts", id.toLowerCase()],
    queryFn: ()=>getPost(id),
    staleTime: 1000*60,
    enabled: !!id
  });
}

export function useUpdatePost(id: string){
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdatePostInput)=> updatePost(id, input),

    onSuccess: async(updatedPost)=>{
      await queryClient.cancelQueries({
        queryKey: ["posts", id.toLowerCase()],
        exact: true
      });

      queryClient.setQueryData(["posts", id.toLowerCase()], updatedPost);

      if(updatedPost.authorUsername){
        void queryClient.invalidateQueries({
          queryKey: ["profiles", "posts", updatedPost.authorUsername], exact: true
        });
      }
      return queryClient.invalidateQueries({queryKey: ["posts"], exact: true});
    }
  });
}

export function useDeletePost(id: string){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ()=> deletePost(id),

        onSuccess: async()=>{
            const detail = ["posts", id.toLowerCase()];
            const feed = ["posts"];
            const matches = (post: Post)=>post.id.toLowerCase() === detail[1];
            const deleted = queryClient.getQueryData<Post>(detail)
                ?? queryClient.getQueryData<Post[]>(feed)?.find(matches)
                ?? queryClient.getQueriesData<Post[]>({queryKey: ["profiles", "posts"]})
                    .map(([, posts])=>posts?.find(matches)).find(Boolean);

            queryClient.removeQueries({queryKey: detail, exact: true});

            // A failed refresh must not leave the deleted text visible.
            const lists = {
              predicate: ({queryKey: key}: {queryKey: readonly unknown[]})=>
                (key[0] === "posts" && key.length === 1) ||
                (key[0] === "profiles" && key[1] === "posts" &&
                  (!deleted?.authorUsername || key[2] === deleted.authorUsername))
            };
            await queryClient.cancelQueries(lists);
            queryClient.setQueriesData<Post[]>(lists, posts=>
              posts?.some(matches) ? posts.filter(post=>!matches(post)) : undefined
            );

            refreshAuthor(queryClient, deleted);
            if(!deleted?.authorUsername){
              void queryClient.invalidateQueries({queryKey: ["profiles", "posts"]});
            }
            void queryClient.invalidateQueries({queryKey: feed, exact: true});
        }
    });
}
