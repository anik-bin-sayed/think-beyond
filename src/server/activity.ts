import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
type DbClient = Prisma.TransactionClient | typeof prisma;
export function recordActivity(db: DbClient, input: { userId?: string | null; type: string; targetId?: string | null; metadata?: Prisma.InputJsonValue }) {
  return db.userActivity.create({ data: { userId: input.userId ?? null, type: input.type, targetId: input.targetId ?? null, ...(input.metadata ? { metadata: input.metadata } : {}) } });
}
