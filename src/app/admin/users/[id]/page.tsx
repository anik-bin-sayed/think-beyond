import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AdminUserDetail } from "@/components/admin-user-detail";
export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!exists) notFound();
  return <AdminUserDetail id={id}/>;
}
