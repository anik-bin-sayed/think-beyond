import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { message } from "@/server/http";
import type { Prisma } from "@prisma/client";
export { recordActivity } from "@/server/activity";

export type AdminActor = { id: string; role: "ADMIN" };
export type AdminResult = { actor: AdminActor } | { response: NextResponse };

export async function requireAdmin(): Promise<AdminResult> {
  const session = await auth();
  if (!session?.user?.id) return { response: message(401, "Sign in required") };
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, suspendedAt: true, bannedAt: true },
  });
  if (!user || user.suspendedAt || user.bannedAt)
    return { response: message(403, "Active administrator access required") };
  if (user.role !== "ADMIN")
    return { response: message(403, "Administrator access required") };
  return { actor: { id: user.id, role: "ADMIN" } };
}

type DbClient = Prisma.TransactionClient | typeof prisma;
export function recordAdminAction(
  db: DbClient,
  input: {
    actorId: string;
    targetId: string;
    targetType: string;
    action: string;
    detail?: string;
    metadata?: Prisma.InputJsonValue;
  },
) {
  return db.moderationAction.create({
    data: {
      actorId: input.actorId,
      targetId: input.targetId,
      targetType: input.targetType,
      action: input.action,
      detail: input.detail,
      ...(input.metadata ? { metadata: input.metadata } : {}),
    },
  });
}

export function pageParams(url: URL) {
  const page = Math.max(
    1,
    Math.min(
      100_000,
      Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1,
    ),
  );
  const pageSize = Math.max(
    1,
    Math.min(
      50,
      Number.parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20,
    ),
  );
  return { page, pageSize, skip: (page - 1) * pageSize };
}

export function dateRange(url: URL, field = "createdAt") {
  const fromRaw = url.searchParams.get("from");
  const toRaw = url.searchParams.get("to");
  const from = fromRaw ? new Date(fromRaw) : null;
  const to = toRaw ? new Date(toRaw) : null;
  if (
    (from && Number.isNaN(from.valueOf())) ||
    (to && Number.isNaN(to.valueOf()))
  )
    return null;
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(toRaw ?? ""))
    to.setUTCHours(23, 59, 59, 999);
  return from || to
    ? {
        [field]: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) },
      }
    : {};
}
