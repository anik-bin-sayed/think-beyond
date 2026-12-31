import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
import { recordAdminAction, requireAdmin } from "@/server/admin";
const schema = z.object({ name: z.string().trim().min(2).max(80), description: z.string().trim().max(300).optional() });
export async function POST(request: Request) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const input = schema.parse(await request.json());
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const item = await prisma.$transaction(async (tx) => {
      const category = await tx.category.create({ data: { ...input, slug } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: category.id, targetType: "CATEGORY", action: "CATEGORY_CREATE", detail: category.name });
      return category;
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) { return apiError(error); }
}
