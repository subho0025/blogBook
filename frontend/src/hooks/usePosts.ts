import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getPosts, createPost, getPost, updatePost, deletePost } from "../api/posts";
import type { UpdatePostInput } from "@/types/post";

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

    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({queryKey: ["profiles"]}),
        queryClient.invalidateQueries({queryKey: ["posts"],exact: true})
      ]);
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

      return Promise.all([
        queryClient.invalidateQueries({queryKey: ["profiles"]}),
        queryClient.invalidateQueries({queryKey: ["posts"],exact: true})
      ]);
    }
  });
}

export function useDeletePost(id: string){
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ()=> deletePost(id),

        onSuccess: ()=>{
            queryClient.removeQueries({
              queryKey: ["posts", id.toLowerCase()],
              exact: true
            });

            return Promise.all([
              queryClient.invalidateQueries({queryKey: ["profiles"]}),
              queryClient.invalidateQueries({queryKey: ["posts"],exact: true})
            ]);
        }
    });
}