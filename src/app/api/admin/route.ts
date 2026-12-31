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
    const [statsRows, popularCategories] = await Promise.all([
      prisma.$queryRaw<Array<{ users: number; activeUsers: number; suspendedUsers: number; bannedUsers: number; posts: number; comments: number; reactions: number; reports: number; newUsersToday: number; newPostsToday: number }>>`
        SELECT
          (SELECT COUNT(*)::int FROM "User") AS "users",
          (SELECT COUNT(*)::int FROM "User" WHERE "lastActiveAt" >= ${activeSince} AND "suspendedAt" IS NULL AND "bannedAt" IS NULL) AS "activeUsers",
          (SELECT COUNT(*)::int FROM "User" WHERE "suspendedAt" IS NOT NULL) AS "suspendedUsers",
          (SELECT COUNT(*)::int FROM "User" WHERE "bannedAt" IS NOT NULL) AS "bannedUsers",
          (SELECT COUNT(*)::int FROM "Post") AS "posts",
          (SELECT COUNT(*)::int FROM "Comment" WHERE "deletedAt" IS NULL) AS "comments",
          (SELECT COUNT(*)::int FROM "PostReaction") AS "reactions",
          (SELECT COUNT(*)::int FROM "Report") AS "reports",
          (SELECT COUNT(*)::int FROM "User" WHERE "createdAt" >= ${startOfToday}) AS "newUsersToday",
          (SELECT COUNT(*)::int FROM "Post" WHERE "createdAt" >= ${startOfToday}) AS "newPostsToday"
      `,
      prisma.category.findMany({ select: { name: true, _count: { select: { posts: true } } }, orderBy: { posts: { _count: "desc" } }, take: 8 }),
    ]);
    return NextResponse.json({ stats: statsRows[0], popularCategories: popularCategories.map((item) => ({ name: item.name, posts: item._count.posts })) });
  } catch (error) { return apiError(error); }
}
