import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { EditPostForm } from "@/components/edit-post-form";
export default async function EditPage({params}:{params:Promise<{id:string}>}){const session=await auth();if(!session?.user?.id)redirect("/login");const {id}=await params;return <main className="min-h-screen bg-[#f7f5f0] px-5 py-8"><div className="mx-auto max-w-[680px]"><Link href="/" className="text-xs font-bold text-[#89877f]">← Cancel</Link><h1 className="serif mt-12 text-4xl">Edit your thought</h1><EditPostForm id={id}/></div></main>}
