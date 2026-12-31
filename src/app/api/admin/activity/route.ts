import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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
    const createdAt = dateRange(url);
    if (!createdAt) return message(400, "Invalid activity date filter");
    const where: Prisma.UserActivityWhereInput = { ...createdAt, ...(q ? { OR: [{ type: { contains: q, mode: "insensitive" } }, { targetId: { contains: q, mode: "insensitive" } }, { user: { OR: [{ username: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } }] } : {}) };
    const rows = await prisma.userActivity.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize + 1, include: { user: { select: { id: true, username: true, name: true, email: true } } } });
    const hasNextPage = rows.length > pageSize;
    return NextResponse.json({ items: rows.slice(0, pageSize), page, pageSize, hasNextPage });
  } catch (error) { return apiError(error); }
}
