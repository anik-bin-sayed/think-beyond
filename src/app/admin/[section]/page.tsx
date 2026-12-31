import { notFound } from "next/navigation";
import { AdminPanel } from "@/components/admin-panel";
export default async function AdminSectionPage({params}:{params:Promise<{section:string}>}){const {section}=await params;if(!["users","reports","categories","settings","posts","comments","activity","audit"].includes(section))notFound();return <AdminPanel section={section}/>}
