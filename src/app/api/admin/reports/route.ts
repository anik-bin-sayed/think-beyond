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
    const statusResult = z.enum(["all", "OPEN", "REVIEWING", "RESOLVED", "DISMISSED"]).safeParse(url.searchParams.get("status") ?? "all");
    if (!statusResult.success) return message(400, "Invalid report status filter");
    const status = statusResult.data;
    const q = url.searchParams.get("q")?.trim();
    const createdAt = dateRange(url);
    if (!createdAt) return message(400, "Invalid report date filter");
    const where: Prisma.ReportWhereInput = {
      ...createdAt,
      ...(status !== "all" ? { status } : {}),
      ...(q ? { OR: [
        { id: { contains: q, mode: "insensitive" } },
        { reason: { contains: q, mode: "insensitive" } },
        { reporter: { OR: [{ username: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }] } },
        { post: { OR: [{ title: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }] } },
        { comment: { content: { contains: q, mode: "insensitive" } } },
        { reportedUser: { OR: [{ username: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } },
      ] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.report.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize, include: { reporter: { select: { id: true, username: true, name: true, email: true } }, post: { select: { id: true, slug: true, title: true, content: true, anonymous: true, authorId: true, coverImage: true, status: true, author: { select: { id: true, username: true, name: true } } } }, comment: { select: { id: true, content: true, deletedAt: true, user: { select: { id: true, username: true, name: true } }, post: { select: { id: true, slug: true, title: true } } } }, reportedUser: { select: { id: true, username: true, name: true } } } }),
      prisma.report.count({ where }),
    ]);
    return NextResponse.json({ items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch (error) { return apiError(error); }
}
