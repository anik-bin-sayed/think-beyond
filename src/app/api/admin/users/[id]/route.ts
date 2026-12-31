import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { dateRange, pageParams, recordAdminAction, requireAdmin } from "@/server/admin";

type Context = { params: Promise<{ id: string }> };
const schema = z.object({ action: z.enum(["suspend", "unsuspend", "ban", "unban"]), detail: z.string().trim().max(500).optional() });

export async function GET(request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    const url = new URL(request.url);
    const section = url.searchParams.get("section") ?? "overview";
    const { page, pageSize, skip } = pageParams(url);
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, username: true, email: true, image: true, coverImage: true, role: true, suspendedAt: true, bannedAt: true, createdAt: true, updatedAt: true, lastActiveAt: true, profile: true, _count: { select: { posts: true, comments: true, reactions: true, reports: true, bookmarks: true, followers: true, follows: true } } } });
    if (!user) return message(404, "User not found");
    if (section === "overview") {
      const latestActivity = await prisma.userActivity.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 10 });
      return NextResponse.json({ user, latestActivity });
    }
    const fromTo = dateRange(url);
    if (!fromTo) return message(400, "Invalid activity date filter");
    const q = url.searchParams.get("q")?.trim();
    let items: unknown[] = [];
    let total = 0;
    if (section === "posts") {
      const where = { authorId: id, ...fromTo, ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { content: { contains: q, mode: "insensitive" as const } }] } : {}) };
      [items, total] = await Promise.all([prisma.post.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { category: true, _count: { select: { comments: true, reactions: true } } } }), prisma.post.count({ where })]);
    } else if (section === "comments") {
      const where = { userId: id, ...fromTo, ...(q ? { content: { contains: q, mode: "insensitive" as const } } : {}) };
      [items, total] = await Promise.all([prisma.comment.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { post: { select: { id: true, slug: true, title: true, anonymous: true } } } }), prisma.comment.count({ where })]);
    } else if (section === "reactions") {
      const where = { userId: id, ...fromTo, ...(q ? { post: { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { id: { contains: q, mode: "insensitive" as const } }] } } : {}) };
      [items, total] = await Promise.all([prisma.postReaction.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { post: { select: { id: true, slug: true, title: true, anonymous: true } } } }), prisma.postReaction.count({ where })]);
    } else if (section === "reports") {
      const where = { reporterId: id, ...fromTo, ...(q ? { reason: { contains: q, mode: "insensitive" as const } } : {}) };
      [items, total] = await Promise.all([prisma.report.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { post: { select: { id: true, slug: true, title: true } }, comment: { select: { id: true, content: true } }, reportedUser: { select: { id: true, username: true } } } }), prisma.report.count({ where })]);
    } else if (section === "bookmarks") {
      const where = { userId: id, ...fromTo, ...(q ? { post: { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { id: { contains: q, mode: "insensitive" as const } }] } } : {}) };
      [items, total] = await Promise.all([prisma.bookmark.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { post: { select: { id: true, slug: true, title: true, anonymous: true, status: true } } } }), prisma.bookmark.count({ where })]);
    } else if (section === "followers" || section === "following") {
      const where = section === "followers" ? { ...fromTo, followingId: id, ...(q ? { follower: { OR: [{ username: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] } } : {}) } : { ...fromTo, followerId: id, ...(q ? { following: { OR: [{ username: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] } } : {}) };
      const [rows, count] = await Promise.all([section === "followers" ? prisma.follow.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { follower: { select: { id: true, username: true, name: true, image: true } } } }) : prisma.follow.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize, include: { following: { select: { id: true, username: true, name: true, image: true } } } }), prisma.follow.count({ where })]);
      items = rows.map((row) => "follower" in row ? { ...row.follower, createdAt: row.createdAt } : { ...row.following, createdAt: row.createdAt });
      total = count;
    } else if (section === "activity") {
      const where = { userId: id, ...fromTo, ...(q ? { type: { contains: q, mode: "insensitive" as const } } : {}) };
      [items, total] = await Promise.all([prisma.userActivity.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: pageSize }), prisma.userActivity.count({ where })]);
    } else return message(400, "Unknown user detail section");
    return NextResponse.json({ user, items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    if (id === access.actor.id) return message(400, "You cannot suspend your own account");
    const input = schema.parse(await request.json());
    const data = input.action === "suspend" ? { suspendedAt: new Date() } : input.action === "unsuspend" ? { suspendedAt: null } : input.action === "ban" ? { bannedAt: new Date() } : { bannedAt: null };
    const user = await prisma.$transaction(async (tx) => {
      const result = await tx.user.update({ where: { id }, data, select: { id: true, username: true, role: true, suspendedAt: true, bannedAt: true } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: id, targetType: "USER", action: input.action.toUpperCase(), detail: input.detail ?? `Account ${input.action}d` });
      await tx.userActivity.create({ data: { userId: id, type: `ACCOUNT_${input.action.toUpperCase()}`, targetId: id, metadata: { actorId: access.actor.id, detail: input.detail ?? null } } });
      return result;
    });
    return NextResponse.json({ user });
  } catch (error) { return apiError(error); }
}
