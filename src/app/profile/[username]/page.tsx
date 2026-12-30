import { ProfileView } from "@/components/profile-view";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
export default async function ProfilePage({params}:{params:Promise<{username:string}>}){const {username}=await params;if(username==="me"){const session=await auth();if(!session?.user?.username)redirect("/login");redirect(`/profile/${session.user.username}`)}return <ProfileView username={username}/>}
