import { baseApi } from "./baseApi";

export type CommunityPost = { id: string; slug: string; title: string; content: string; language: "en"|"bn"; anonymous: boolean; visibility:"PUBLIC"|"PRIVATE"; coverImage: string|null; createdAt: string; category: {name:string;slug:string}|null; tags: string[]; author: {name:string|null;username:string|null;image:string|null}|null; commentCount:number; reactionCount:number; reactionCounts:Record<string,number>; myReaction:string|null; isSaved:boolean; isOwner:boolean };
type PostPage = { items: CommunityPost[]; nextCursor: string|null };
export type CommentItem = { id:string; content:string; createdAt:string; user:{username:string;name:string|null;image:string|null}; replies:CommentItem[] };
type FeedArgs = { cursor?:string; sort?:string; category?:string; tag?:string; q?:string };
export const postsApi = baseApi.injectEndpoints({ endpoints:(build)=>({
  getPosts:build.query<PostPage,FeedArgs>({ query:({cursor,sort="latest",category,tag,q})=>({url:"posts",params:{...(sort?{sort}:{}),...(cursor?{cursor}:{}),...(category?{category}:{}),...(tag?{tag}:{}),...(q?{q}:{})}}), providesTags:(result)=>[{type:"Posts",id:"LIST"},...(result?.items??[]).map((post)=>({type:"Post" as const,id:post.id}))] }),
  createPost:build.mutation<{item:CommunityPost},{title:string;content:string;categorySlug?:string;tags:string[];language:"en"|"bn";anonymous:boolean;visibility:"PUBLIC"|"PRIVATE";status:"DRAFT"|"PUBLISHED";coverImage:string|null;coverImagePublicId:string|null}>({query:(body)=>({url:"posts",method:"POST",body}),invalidatesTags:[{type:"Posts",id:"LIST"}]}),
  updatePost:build.mutation<{item:CommunityPost},{id:string;data:Record<string,unknown>}>({query:({id,data})=>({url:`posts/${id}`,method:"PATCH",body:data}),invalidatesTags:(_result,_error,arg)=>[{type:"Posts",id:"LIST"},{type:"Post",id:arg.id}]}),
  deletePost:build.mutation<{success:boolean},string>({query:(id)=>({url:`posts/${id}`,method:"DELETE"}),invalidatesTags:[{type:"Posts",id:"LIST"}]}),
  setReaction:build.mutation<{myReaction:string;reactionCounts:Record<string,number>},{id:string;type:string}>({query:({id,type})=>({url:`posts/${id}/reaction`,method:"PUT",body:{type}}),invalidatesTags:(_result,_error,arg)=>[{type:"Post",id:arg.id},{type:"Posts",id:"LIST"}]}),
  removeReaction:build.mutation<{success:boolean},string>({query:(id)=>({url:`posts/${id}/reaction`,method:"DELETE"}),invalidatesTags:(_result,_error,id)=>[{type:"Post",id},{type:"Posts",id:"LIST"}]}),
  setBookmark:build.mutation<{saved:boolean},{id:string;saved:boolean}>({query:({id,saved})=>({url:`posts/${id}/bookmark`,method:saved?"DELETE":"PUT"}),invalidatesTags:(_result,_error)=>[{type:"Posts",id:"LIST"},{type:"Bookmarks",id:"LIST"}]}),
  getPost:build.query<{item:CommunityPost},{id:string}>({query:({id})=>`posts/${id}`,providesTags:(_result,_error,arg)=>[{type:"Post",id:arg.id}]}),
  getComments:build.query<{items:CommentItem[];nextCursor:string|null},{id:string;cursor?:string}>({query:({id,cursor})=>({url:`posts/${id}/comments`,params:cursor?{cursor}:undefined}),providesTags:(_result,_error,arg)=>[{type:"Comments",id:arg.id}]}),
  createComment:build.mutation<{item:CommentItem},{id:string;content:string;parentId?:string}>({query:({id,...body})=>({url:`posts/${id}/comments`,method:"POST",body}),invalidatesTags:(_result,_error,arg)=>[{type:"Comments",id:arg.id},{type:"Post",id:arg.id},{type:"Posts",id:"LIST"}]}),
}) });
export const { useGetPostsQuery,useLazyGetPostsQuery,useCreatePostMutation,useUpdatePostMutation,useDeletePostMutation,useSetReactionMutation,useRemoveReactionMutation,useSetBookmarkMutation,useGetPostQuery,useGetCommentsQuery,useCreateCommentMutation } = postsApi;
