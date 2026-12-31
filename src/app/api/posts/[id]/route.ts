import { NextResponse } from "next/server";
import { PostStatus, Visibility } from "@prisma/client";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { publicPostSelect, serializePost, viewerRelations } from "@/server/posts";
import { recordActivity } from "@/server/activity";

const updateSchema = z.object({ title: z.string().trim().min(1).max(180).optional(), content: z.string().trim().min(1).max(30000).optional(), categorySlug: z.string().nullable().optional(), tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(), language: z.enum(["en", "bn"]).optional(), anonymous: z.boolean().optional(), visibility: z.enum(["PUBLIC", "PRIVATE"]).optional(), status: z.enum(["DRAFT", "PUBLISHED"]).optional(), coverImage: z.string().url().refine((value)=>new URL(value).hostname==="res.cloudinary.com").nullable().optional(),coverImagePublicId:z.string().max(255).nullable().optional() });
type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params; const viewerId = (await auth())?.user?.id;
    const post = await prisma.post.findFirst({ where: { OR: [{ id }, { slug: id }] }, select: { ...publicPostSelect, ...viewerRelations(viewerId), authorId: true } });
    if (!post || post.status === PostStatus.ARCHIVED || ((post.status === PostStatus.DRAFT || post.visibility === Visibility.PRIVATE) && post.authorId !== viewerId)) return message(404, "Thought not found");
    return NextResponse.json({ item: serializePost(post, viewerId) });
  } catch (error) { return apiError(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const session = await auth(); if (!session?.user?.id) return message(401, "Sign in required");
    const { id } = await params; const input = updateSchema.parse(await request.json());
    if(input.coverImagePublicId&&!input.coverImagePublicId.startsWith(`think-beyond/${session.user.id}/post-cover/`))return message(400,"Invalid image ownership");
    const existing = await prisma.post.findFirst({ where: { OR: [{ id }, { slug: id }], authorId: session.user.id, status: { not: PostStatus.ARCHIVED } } });
    if (!existing) return message(404, "Thought not found");
    const category = input.categorySlug === undefined ? undefined : input.categorySlug ? await prisma.category.findUnique({ where: { slug: input.categorySlug } }) : null;
    if (input.categorySlug && !category) return message(400, "Category not found");
    const data = { ...(input.title === undefined ? {} : { title: input.title }), ...(input.content === undefined ? {} : { content: input.content }), ...(input.language === undefined ? {} : { language: input.language }), ...(input.anonymous === undefined ? {} : { anonymous: input.anonymous }), ...(input.visibility === undefined ? {} : { visibility: input.visibility }), ...(input.status === undefined ? {} : { status: input.status }), ...(input.coverImage === undefined ? {} : { coverImage: input.coverImage }), ...(input.coverImagePublicId === undefined ? {} : { coverImagePublicId: input.coverImagePublicId }), ...(input.categorySlug === undefined ? {} : { categoryId: category?.id ?? null }) };
    const post = await prisma.$transaction(async (tx) => {
      if (input.tags) await tx.postTag.deleteMany({ where: { postId: existing.id } });
      const updated=await tx.post.update({ where: { id: existing.id }, data: { ...data, ...(input.tags ? { tags: { create: await Promise.all([...new Set(input.tags.map((tag) => tag.toLowerCase()))].map((name) => tx.tag.upsert({ where: { name }, update: {}, create: { name } }).then((tag) => ({ tag: { connect: { id: tag.id } } })))) } } : {}) }, select: { ...publicPostSelect, ...viewerRelations(session.user.id), authorId: true } });
      await recordActivity(tx,{userId:session.user.id,type:"POST_UPDATED",targetId:existing.id});
      return updated;
    });
    return NextResponse.json({ item: serializePost(post, session.user.id) });
  } catch (error) { return apiError(error); }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const session = await auth(); if (!session?.user?.id) return message(401, "Sign in required");
    const { id } = await params; const post = await prisma.post.findFirst({ where: { OR: [{ id }, { slug: id }], authorId: session.user.id } });
    if (!post) return message(404, "Thought not found");
    await prisma.$transaction(async(tx)=>{await tx.post.update({ where: { id: post.id }, data: { status: PostStatus.ARCHIVED } });await recordActivity(tx,{userId:session.user.id,type:"POST_ARCHIVED",targetId:post.id})});
    return NextResponse.json({ success: true });
  } catch (error) { return apiError(error); }
}
