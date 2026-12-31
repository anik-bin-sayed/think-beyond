import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
import { recordAdminAction, requireAdmin } from "@/server/admin";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ status: z.enum(["PUBLISHED", "ARCHIVED"]), detail: z.string().trim().max(500).optional() });
export async function PATCH(request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    const input = schema.parse(await request.json());
    const item = await prisma.$transaction(async (tx) => {
      const post = await tx.post.update({ where: { id }, data: { status: input.status } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: id, targetType: "POST", action: `POST_${input.status}`, detail: input.detail ?? `Post ${input.status.toLowerCase()}` });
      await tx.userActivity.create({ data: { userId: post.authorId, type: `POST_${input.status}`, targetId: id, metadata: { actorId: access.actor.id, detail: input.detail ?? null } } });
      return post;
    });
    return NextResponse.json({ item: { id: item.id, slug: item.slug, status: item.status } });
  } catch (error) { return apiError(error); }
}
