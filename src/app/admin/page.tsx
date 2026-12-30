import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminPanel } from "@/components/admin-panel";
export default async function AdminPage(){const session=await auth();if(!session?.user?.id)redirect("/login");if(session.user.role!=="ADMIN"&&session.user.role!=="MODERATOR")redirect("/");return <AdminPanel/>}
