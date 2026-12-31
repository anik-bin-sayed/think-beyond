import { NextResponse } from "next/server";
import { ReportStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/server/http";
import { recordAdminAction, requireAdmin } from "@/server/admin";
type Context = { params: Promise<{ id: string }> };
const schema = z.object({ status: z.nativeEnum(ReportStatus), detail: z.string().trim().max(500).optional() });
export async function PATCH(request: Request, { params }: Context) {
  try {
    const access = await requireAdmin();
    if ("response" in access) return access.response;
    const { id } = await params;
    const input = schema.parse(await request.json());
    const item = await prisma.$transaction(async (tx) => {
      const report = await tx.report.update({ where: { id }, data: { status: input.status } });
      await recordAdminAction(tx, { actorId: access.actor.id, targetId: id, targetType: "REPORT", action: `REPORT_${input.status}`, detail: input.detail ?? `Report marked ${input.status.toLowerCase()}`, metadata: { postId: report.postId, commentId: report.commentId, reportedUserId: report.reportedUserId } });
      return report;
    });
    return NextResponse.json({ item });
  } catch (error) { return apiError(error); }
}
