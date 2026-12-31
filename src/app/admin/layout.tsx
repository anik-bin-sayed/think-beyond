import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, suspendedAt: true, bannedAt: true },
  });
  if (!user || user.role !== "ADMIN" || user.suspendedAt || user.bannedAt)
    redirect("/");
  return children;
}
