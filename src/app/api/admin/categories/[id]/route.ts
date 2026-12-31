import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { recordAdminAction, requireAdmin } from "@/server/admin";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ name: z.string().trim().min(2).max(80).optional(), description: z.string().trim().max(300).nullable().optional() });
export async function PATCH(request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    const input = schema.parse(await request.json());
    if (!input.name && input.description === undefined) return message(400, "No category changes supplied");
    const item = await prisma.$transaction(async (tx) => {
      const category = await tx.category.update({ where: { id }, data: { ...input, ...(input.name ? { slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") } : {}) } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: id, targetType: "CATEGORY", action: "CATEGORY_UPDATE", detail: category.name, metadata: input });
      return category;
    });
    return NextResponse.json({ item });
  } catch (error) { return apiError(error); }
}
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    await prisma.$transaction(async (tx) => {
      const item = await tx.category.delete({ where: { id } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: id, targetType: "CATEGORY", action: "CATEGORY_DELETE", detail: item.name });
    });
    return NextResponse.json({ success: true });
  } catch (error) { return apiError(error); }
}
