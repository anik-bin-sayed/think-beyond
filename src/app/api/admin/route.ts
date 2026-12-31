import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
import { requireAdmin } from "@/server/admin";

export async function GET() {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    const activeSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [users, activeUsers, suspendedUsers, bannedUsers, posts, comments, reactions, reports, newUsersToday, newPostsToday, popularCategories] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { lastActiveAt: { gte: activeSince }, suspendedAt: null, bannedAt: null } }),
      prisma.user.count({ where: { suspendedAt: { not: null } } }),
      prisma.user.count({ where: { bannedAt: { not: null } } }),
      prisma.post.count(),
      prisma.comment.count({ where: { deletedAt: null } }),
      prisma.postReaction.count(),
      prisma.report.count(),
      prisma.user.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.post.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.category.findMany({ select: { name: true, _count: { select: { posts: true } } }, orderBy: { posts: { _count: "desc" } }, take: 8 }),
    ]);
    return NextResponse.json({ stats: { users, activeUsers, suspendedUsers, bannedUsers, posts, comments, reactions, reports, newUsersToday, newPostsToday }, popularCategories: popularCategories.map((item) => ({ name: item.name, posts: item._count.posts })) });
  } catch (error) { return apiError(error); }
}
