import { baseApi } from "./baseApi";
export const authApi = baseApi.injectEndpoints({ endpoints:(build)=>({ register:build.mutation<{user:{id:string;username:string;email:string}},{name:string;username:string;email:string;password:string}>({query:(body)=>({url:"auth/register",method:"POST",body}),invalidatesTags:["Profile"]}) }) });
export const {useRegisterMutation}=authApi;
