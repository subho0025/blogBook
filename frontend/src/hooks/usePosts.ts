import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getPosts, createPost, getPost, updatePost, deletePost } from "../api/posts";
import type { Post, UpdatePostInput } from "@/types/post";
import { useCheckViewer } from "./useProfiles";

// Refresh only the author's timeline and counts. Closed views stay idle.
function refreshAuthor(client: QueryClient, post?: Post){
  if(!post) return;
  if(post.authorId){
    void client.invalidateQueries({
      queryKey: ["profiles", "me", post.authorId], exact:true, refetchType: "none"
    });
  }
  if(post.authorUsername){
    void client.invalidateQueries({queryKey: ["profiles", "public", post.authorUsername]});
    void client.invalidateQueries({queryKey: ["profiles", "posts", post.authorUsername]});
  }
}

export function usePosts(viewerId: string | null | undefined) {

    const checkViewer = useCheckViewer(viewerId);

    return useQuery({
        queryKey: ["posts", "feed", {viewerId}],
        queryFn: async()=>{
            const posts = await getPosts();
            posts.forEach(checkViewer);
            return posts;
        },
        enabled: viewerId !== undefined,
        staleTime: 1000 * 60,
        retry: false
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
      void queryClient.invalidateQueries({queryKey: ["posts", "feed"]});
    },
  });
}

export function usePost(id: string, viewerId: string | null | undefined){

    const checkViewer = useCheckViewer(viewerId);

    return useQuery({
        queryKey: ["posts", "detail", id.toLowerCase(), {viewerId}],
        queryFn: async()=>{
            const post = await getPost(id);
            checkViewer(post);
            return post;
        },
        staleTime: 1000 * 60,
        enabled: !!id && viewerId !== undefined,
        retry: false
    });
}

export function useUpdatePost(id: string){
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdatePostInput)=> updatePost(id, input),

    onSuccess: async(updatedPost)=>{
      const detail = ["posts", "detail", updatedPost.id.toLowerCase()];
      const viewerId = updatedPost.viewerId;
      const current = [...detail, {viewerId}];

      await queryClient.cancelQueries({
          queryKey: current,
          exact: true
      });

      queryClient.setQueryData(current, updatedPost); 

      void queryClient.invalidateQueries({
          queryKey: detail,
          predicate: query=>
              (query.state.data as Post | undefined)?.viewerId !== viewerId
      });

      if(updatedPost.authorUsername){
        void queryClient.invalidateQueries({
          queryKey: ["profiles", "posts", updatedPost.authorUsername]
        });
      }
      return queryClient.invalidateQueries({queryKey: ["posts", "feed"]});
    }
  });
}

export function useDeletePost(id: string){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ()=> deletePost(id),

        onSuccess: async()=>{
          const postId = id.toLowerCase();
          const detail = ["posts", "detail", postId];
          const feed = ["posts", "feed"];

          const matches = (post: Post)=>post.id.toLowerCase() === postId;

          const deleted = queryClient.getQueriesData<Post>({queryKey: detail})
              .find(([, post])=>post !== undefined)?.[1]
              ?? queryClient.getQueriesData<Post[]>({queryKey: feed})
                  .map(([, posts])=>posts?.find(matches)).find(Boolean)
              ?? queryClient.getQueriesData<Post[]>({
                  queryKey: ["profiles", "posts"]
              }).map(([, posts])=>posts?.find(matches)).find(Boolean);

          queryClient.removeQueries({queryKey: detail});

          const lists = {
              predicate: ({queryKey: key}: {queryKey: readonly unknown[]})=>
                  (key[0] === "posts" && key[1] === "feed") ||
                  (key[0] === "profiles" && key[1] === "posts" &&
                      (!deleted?.authorUsername ||
                          key[2] === deleted.authorUsername))
          };

          await queryClient.cancelQueries(lists);

          queryClient.setQueriesData<Post[]>(lists, posts=>
              posts?.some(matches)
                  ? posts.filter(post=>!matches(post))
                  : undefined
          );

          refreshAuthor(queryClient, deleted);

          if(!deleted?.authorUsername){
              void queryClient.invalidateQueries({
                  queryKey: ["profiles", "posts"]
              });
          }

          void queryClient.invalidateQueries({queryKey: feed});
      }
    });
}


function refreshReactions(client: QueryClient){
    return Promise.all([
        client.invalidateQueries({queryKey: ["posts"]}),
        client.invalidateQueries({queryKey: ["profiles", "posts"]})
    ]);
}