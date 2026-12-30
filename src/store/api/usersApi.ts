import { baseApi } from "./baseApi";
import type { CommunityPost } from "./postsApi";
export type AdminReport={id:string;status:string;reason:string;reporter:{username:string};post:{id:string;slug:string;title:string;anonymous:boolean}|null;comment:{id:string;content:string}|null;reportedUser:{username:string}|null};
export const usersApi = baseApi.injectEndpoints({endpoints:(build)=>({
  getProfile:build.query<{profile:Record<string,unknown>;posts:CommunityPost[];counts:{followers:number;following:number};isFollowing:boolean},{username:string}>({query:({username})=>`profiles/${username}`,providesTags:(_r,_e,arg)=>[{type:"Profile",id:arg.username}]}),
  updateProfile:build.mutation<{user:{username:string}},{username:string;data:Record<string,unknown>}>({query:({username,data})=>({url:`profiles/${username}`,method:"PATCH",body:data}),invalidatesTags:["Profile"]}),
  follow:build.mutation<{following:boolean},{username:string;following:boolean}>({query:({username,following})=>({url:`follows/${username}`,method:following?"DELETE":"PUT"}),invalidatesTags:["Profile","Following"]}),
  getBookmarks:build.query<{items:CommunityPost[];nextCursor:string|null},void>({query:()=>"bookmarks",providesTags:[{type:"Bookmarks",id:"LIST"}]}),
  getNotifications:build.query<{items:unknown[];unreadCount:number},void>({query:()=>"notifications",providesTags:["Notifications"]}),
  markNotificationsRead:build.mutation<{updated:number},{id?:string;all?:boolean}>({query:(body)=>({url:"notifications",method:"PATCH",body}),invalidatesTags:["Notifications"]}),
  getCategories:build.query<{items:{id:string;name:string;slug:string;postCount:number}[]},void>({query:()=>"categories",providesTags:["Categories"]}),
  getUploadSignature:build.mutation<{cloudName:string;apiKey:string;timestamp:number;folder:string;signature:string;maxBytes:number;allowedFormats:string[]},{kind:"post-cover"|"profile"|"profile-cover"}>({query:(body)=>({url:"uploads/sign",method:"POST",body})}),
  getRecommended:build.query<{items:{id:string;username:string;name:string|null;image:string|null;followerCount:number;isFollowing:boolean}[]},void>({query:()=>"users/recommended",providesTags:["Following"]}),
  search:build.query<{posts:import("./postsApi").CommunityPost[];writers:{username:string;name:string|null;image:string|null}[];categories:{name:string;slug:string}[]},{q:string}>({query:({q})=>({url:"search",params:{q}})}),
  adminOverview:build.query<{stats:Record<string,number>;popularCategories:{name:string;posts:number}[]},void>({query:()=>"admin",providesTags:["Notifications"]}),
  adminUsers:build.query<{items:{id:string;username:string;name:string|null;email:string;role:string;suspendedAt:string|null;bannedAt:string|null}[]},void>({query:()=>"admin/users",providesTags:["Profile"]}),
  adminPosts:build.query<{items:{id:string;title:string;slug:string;status:string;anonymous:boolean;author:{username:string;name:string|null;email:string};category:{name:string}|null}[]},void>({query:()=>"admin/posts",providesTags:[{type:"Posts",id:"LIST"}]}),
  adminReports:build.query<{items:AdminReport[]},void>({query:()=>"admin/reports",providesTags:["Notifications"]}),
  moderateUser:build.mutation<{user:unknown},{id:string;action:"suspend"|"unsuspend"|"ban"|"unban"}>({query:({id,action})=>({url:`admin/users/${id}`,method:"PATCH",body:{action}}),invalidatesTags:["Profile","Notifications"]}),
  moderatePost:build.mutation<{item:unknown},{id:string;status:"PUBLISHED"|"ARCHIVED"}>({query:({id,status})=>({url:`admin/posts/${id}`,method:"PATCH",body:{status}}),invalidatesTags:[{type:"Posts",id:"LIST"}]}),
  reviewReport:build.mutation<{item:unknown},{id:string;status:"REVIEWING"|"RESOLVED"|"DISMISSED"}>({query:({id,status})=>({url:`admin/reports/${id}`,method:"PATCH",body:{status}}),invalidatesTags:["Notifications"]}),
  reportContent:build.mutation<{item:{id:string;status:string}},{postId?:string;commentId?:string;username?:string;reason:string}>({query:(body)=>({url:"reports",method:"POST",body})}),
  createCategory:build.mutation<{item:{id:string;name:string;slug:string}},{name:string;description?:string}>({query:(body)=>({url:"admin/categories",method:"POST",body}),invalidatesTags:["Categories"]}),
  updateCategory:build.mutation<{item:unknown},{id:string;name?:string;description?:string|null}>({query:({id,...body})=>({url:`admin/categories/${id}`,method:"PATCH",body}),invalidatesTags:["Categories"]}),
  deleteCategory:build.mutation<{success:boolean},string>({query:(id)=>({url:`admin/categories/${id}`,method:"DELETE"}),invalidatesTags:["Categories"]}),
})});
export const {useGetProfileQuery,useUpdateProfileMutation,useFollowMutation,useGetBookmarksQuery,useGetNotificationsQuery,useMarkNotificationsReadMutation,useGetCategoriesQuery,useGetUploadSignatureMutation,useGetRecommendedQuery,useSearchQuery,useAdminOverviewQuery,useAdminUsersQuery,useAdminPostsQuery,useAdminReportsQuery,useModerateUserMutation,useModeratePostMutation,useReviewReportMutation,useReportContentMutation,useCreateCategoryMutation,useUpdateCategoryMutation,useDeleteCategoryMutation}=usersApi;
