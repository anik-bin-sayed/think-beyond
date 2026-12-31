import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { apiError, message } from "@/server/http";
import { publicPostSelect, serializePost, viewerRelations, visiblePostWhere } from "@/server/posts";
import { rateLimit } from "@/server/rate-limit";
import { recordActivity } from "@/server/activity";

const cloudinaryUrl=z.string().url().refine((value)=>new URL(value).hostname==="res.cloudinary.com","Expected Cloudinary URL");
const createSchema = z.object({ title: z.string().trim().min(1).max(180), content: z.string().trim().min(1).max(30000), categorySlug: z.string().optional().nullable(), tags: z.array(z.string().trim().min(1).max(32)).max(8).default([]), language: z.enum(["en", "bn"]).default("en"), anonymous: z.boolean().default(false), visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"), status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"), coverImage: cloudinaryUrl.optional().nullable(), coverImagePublicId:z.string().max(255).optional().nullable() });
export async function GET(request: Request) {
  try {
    const session = await auth(); const viewerId = session?.user?.id;
    const url = new URL(request.url); const take = Math.min(Math.max(Number(url.searchParams.get("take") || 10), 1), 30); const cursor = url.searchParams.get("cursor");
    const sort = url.searchParams.get("sort") ?? "latest"; const category = url.searchParams.get("category"); const tag = url.searchParams.get("tag"); const q = url.searchParams.get("q")?.trim();
    const following = sort === "following" && viewerId ? await prisma.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } }) : [];
    const blocked = viewerId ? await prisma.blockedUser.findMany({ where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] }, select: { blockerId: true, blockedId: true } }) : [];
    const hiddenAuthors = blocked.map((item) => item.blockerId === viewerId ? item.blockedId : item.blockerId);
    const where = { AND: [visiblePostWhere(viewerId), ...(hiddenAuthors.length ? [{ authorId: { notIn: hiddenAuthors } }] : []), ...(sort === "following" ? [{ authorId: { in: following.map((item) => item.followingId) } }] : []), ...(category ? [{ category: { slug: category } }] : []), ...(tag ? [{ tags: { some: { tag: { name: { equals: tag, mode: "insensitive" as const } } } } }] : []), ...(q ? [{ OR: [{ title: { contains: q, mode: "insensitive" as const } }, { content: { contains: q, mode: "insensitive" as const } }, { tags: { some: { tag: { name: { contains: q, mode: "insensitive" as const } } } } }] }] : [])] };
    const orderBy = sort === "trending" ? [{ reactions: { _count: "desc" as const } }, { createdAt: "desc" as const }] : [{ createdAt: "desc" as const }];
    const rows = await prisma.post.findMany({ where, take: take + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), orderBy, select: { ...publicPostSelect, ...viewerRelations(viewerId) } });
    const hasMore = rows.length > take; const page = rows.slice(0, take);
    return NextResponse.json({ items: page.map((post) => serializePost(post, viewerId)), nextCursor: hasMore ? page.at(-1)?.id ?? null : null });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    const session = await auth(); if (!session?.user?.id) return message(401, "Sign in to publish a thought");
    const retryAfter=rateLimit(request,`posts:${session.user.id}`,20,60*60*1000);if(retryAfter)return NextResponse.json({error:"Posting too quickly. Try again later."},{status:429,headers:{"Retry-After":String(retryAfter)}});
    const input = createSchema.parse(await request.json());
    if(input.coverImagePublicId&&!input.coverImagePublicId.startsWith(`think-beyond/${session.user.id}/post-cover/`))return message(400,"Invalid image ownership");
    const category = input.categorySlug ? await prisma.category.findUnique({ where: { slug: input.categorySlug } }) : null;
    if (input.categorySlug && !category) return message(400, "Category not found");
    const slug = `${input.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "thought"}-${crypto.randomUUID().slice(0, 8)}`;
    const post = await prisma.$transaction(async (tx) => {
      const tagRows = await Promise.all([...new Set(input.tags.map((tag) => tag.toLowerCase()))].map((name) => tx.tag.upsert({ where: { name }, update: {}, create: { name } })));
      const created = await tx.post.create({ data: { slug, authorId: session.user.id, title: input.title, content: input.content, language: input.language, anonymous: input.anonymous, visibility: input.visibility, status: input.status, coverImage: input.coverImage, coverImagePublicId:input.coverImagePublicId, categoryId: category?.id, tags: { create: tagRows.map((tag) => ({ tag: { connect: { id: tag.id } } })) } }, select: publicPostSelect });
      await recordActivity(tx, { userId: session.user.id, type: input.status === "DRAFT" ? "POST_DRAFT_CREATED" : "POST_CREATED", targetId: created.id });
      return created;
    });
    return NextResponse.json({ item: serializePost(post, session.user.id) }, { status: 201 });
  } catch (error) { return apiError(error); }
}
