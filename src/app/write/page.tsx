import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PostComposer } from "@/components/post-composer";
export default async function WritePage(){const session=await auth();if(!session?.user?.id)redirect("/login");return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8 text-[#20211f]"><div className="mx-auto max-w-[720px]"><Link href="/" className="text-xs font-bold text-[#89877f]">← Back to the community</Link><h1 className="serif mt-12 text-4xl">Share a thought</h1><p className="mt-3 text-sm text-[#89877f]">Write freely. Choose whether to share your name.</p><PostComposer/></div></main>}
