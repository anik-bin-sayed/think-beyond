import { notFound,redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminPanel } from "@/components/admin-panel";
export default async function AdminSectionPage({params}:{params:Promise<{section:string}>}){const session=await auth();if(!session?.user?.id)redirect("/login");if(session.user.role!=="ADMIN")redirect("/");const {section}=await params;if(!["users","reports","categories","settings","posts","comments","activity","audit"].includes(section))notFound();return <AdminPanel section={section}/>}
