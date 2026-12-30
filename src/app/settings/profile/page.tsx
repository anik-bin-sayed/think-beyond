import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { ProfileEditor } from "@/components/profile-editor";
export default async function ProfileSettingsPage(){const session=await auth();if(!session?.user?.username)redirect("/login");return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#20211f]"><div className="mx-auto max-w-[680px]"><Link href={`/profile/${session.user.username}`} className="text-xs font-bold text-[#89877f]">← Your profile</Link><h1 className="serif mt-12 text-4xl">Profile settings</h1><p className="mt-3 text-sm text-[#89877f]">Update how you show up in the community.</p><ProfileEditor username={session.user.username}/></div></main>}
