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
    const statusResult = z.enum(["all", "DRAFT", "PUBLISHED", "ARCHIVED"]).safeParse(url.searchParams.get("status") ?? "all");
    const anonymousResult = z.enum(["all", "true", "false"]).safeParse(url.searchParams.get("anonymous") ?? "all");
    if (!statusResult.success || !anonymousResult.success) return message(400, "Invalid post filters");
    const status = statusResult.data;
    const anonymous = anonymousResult.data;
    const createdAt = dateRange(url);
    if (!createdAt) return message(400, "Invalid post date filter");
    const where: Prisma.PostWhereInput = {
      ...createdAt,
      ...(status !== "all" ? { status } : {}),
      ...(anonymous === "true" ? { anonymous: true } : anonymous === "false" ? { anonymous: false } : {}),
      ...(q ? { OR: [
        { id: { contains: q, mode: "insensitive" } },
        { title: { contains: q, mode: "insensitive" } },
        { content: { contains: q, mode: "insensitive" } },
        { author: { OR: [{ name: { contains: q, mode: "insensitive" } }, { username: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.post.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize, include: { author: { select: { id: true, username: true, name: true, email: true, image: true } }, category: { select: { name: true } }, images: { orderBy: { position: "asc" } }, _count: { select: { comments: true, reactions: true } } } }),
      prisma.post.count({ where }),
    ]);
    return NextResponse.json({ items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}
