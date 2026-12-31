import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { dateRange, pageParams, requireAdmin } from "@/server/admin";

export async function GET(request: Request) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const url = new URL(request.url);
    const { page, pageSize, skip } = pageParams(url);
    const q = url.searchParams.get("q")?.trim();
    const statusResult = z.enum(["all", "active", "suspended", "banned", "admin"]).safeParse(url.searchParams.get("status") ?? "all");
    if (!statusResult.success) return message(400, "Invalid user status filter");
    const status = statusResult.data;
    const createdAt = dateRange(url);
    if (!createdAt) return message(400, "Invalid registration date filter");
    const where: Prisma.UserWhereInput = {
      ...createdAt,
      ...(q ? { OR: [
        { id: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { username: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ] } : {}),
      ...(status === "suspended" ? { suspendedAt: { not: null } } : {}),
      ...(status === "banned" ? { bannedAt: { not: null } } : {}),
      ...(status === "active" ? { suspendedAt: null, bannedAt: null } : {}),
      ...(status === "admin" ? { role: "ADMIN" } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize, select: { id: true, name: true, username: true, email: true, image: true, coverImage: true, role: true, suspendedAt: true, bannedAt: true, lastActiveAt: true, createdAt: true, _count: { select: { posts: true, comments: true, reactions: true, reports: true, bookmarks: true, followers: true, follows: true } } } }),
      prisma.user.count({ where }),
    ]);
    return NextResponse.json({ items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}
