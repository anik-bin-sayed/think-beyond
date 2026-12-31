import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
import { recordAdminAction, requireAdmin } from "@/server/admin";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ action: z.enum(["delete", "restore"]), detail: z.string().trim().max(500).optional() });
export async function PATCH(request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    const input = schema.parse(await request.json());
    const item = await prisma.$transaction(async (tx) => {
      const comment = await tx.comment.update({ where: { id }, data: { deletedAt: input.action === "delete" ? new Date() : null } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: id, targetType: "COMMENT", action: `COMMENT_${input.action.toUpperCase()}`, detail: input.detail ?? `Comment ${input.action}d`, metadata: { postId: comment.postId, userId: comment.userId } });
      await tx.userActivity.create({ data: { userId: comment.userId, type: `COMMENT_${input.action.toUpperCase()}`, targetId: id, metadata: { actorId: access.actor.id, postId: comment.postId } } });
      return comment;
    });
    return NextResponse.json({ item });
  } catch (error) { return apiError(error); }
}
