import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
const readSchema = z.object({ id: z.string().optional(), all: z.boolean().optional() });
export async function GET() {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in to view notifications"); const [items, unreadCount] = await Promise.all([prisma.notification.findMany({ where: { recipientId: viewer.id }, orderBy: { createdAt: "desc" }, take: 50, include: { actor: { select: { id: true, username: true, name: true, image: true } } } }), prisma.notification.count({ where: { recipientId: viewer.id, readAt: null } })]); return NextResponse.json({ items, unreadCount }); }
  catch (error) { return apiError(error); }
}
export async function PATCH(request: Request) {
  try { const viewer = (await auth())?.user; if (!viewer?.id) return message(401, "Sign in required"); const input = readSchema.parse(await request.json()); const result = input.all ? await prisma.notification.updateMany({ where: { recipientId: viewer.id, readAt: null }, data: { readAt: new Date() } }) : input.id ? await prisma.notification.updateMany({ where: { id: input.id, recipientId: viewer.id, readAt: null }, data: { readAt: new Date() } }) : null; if (!result) return message(400, "Specify a notification or all=true"); return NextResponse.json({ updated: result.count }); }
  catch (error) { return apiError(error); }
}
