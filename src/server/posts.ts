import { PostStatus, Visibility } from "@prisma/client";

export const publicPostSelect = {
  id: true,
  slug: true,
  authorId: true,
  title: true,
  content: true,
  language: true,
  anonymous: true,
  status: true,
  visibility: true,
  coverImage: true,
  createdAt: true,
  category: { select: { name: true, slug: true } },
  tags: { select: { tag: { select: { name: true } } } },
  author: { select: { id: true, username: true, name: true, image: true } },
  _count: { select: { comments: { where: { deletedAt: null } }, reactions: true } },
} as const;

type PostRecord = {
  id: string;
  slug: string;
  authorId: string;
  anonymous: boolean;
  author: {
    id: string;
    username: string;
    name: string | null;
    image: string | null;
  } | null;
  tags?: { tag: { name: string } }[];
  reactions?: { userId: string; type: string }[];
  bookmarks?: { userId: string }[];
  _count?: { comments: number; reactions: number };
  [key: string]: unknown;
};
export function serializePost(post: PostRecord, viewerId?: string) {
  const { author, authorId, _count, reactions, bookmarks, ...fields } = post;
  return {
    ...fields,
    author: post.anonymous
      ? { name: "Someone, quietly", username: null, image: null }
      : author
        ? { username: author.username, name: author.name, image: author.image }
        : null,
    tags: post.tags?.map((item) => item.tag.name) ?? [],
    reactionCounts: reactions
      ? reactions.reduce<Record<string, number>>((counts, reaction) => {
          counts[reaction.type] = (counts[reaction.type] ?? 0) + 1;
          return counts;
        }, {})
      : {},
    myReaction: viewerId
      ? (reactions?.find((reaction) => reaction.userId === viewerId)?.type ??
        null)
      : null,
    isSaved: viewerId
      ? Boolean(bookmarks?.some((bookmark) => bookmark.userId === viewerId))
      : false,
    commentCount: _count?.comments ?? 0,
    reactionCount: _count?.reactions ?? reactions?.length ?? 0,
    isOwner: Boolean(viewerId && authorId === viewerId),
  };
}

export function visiblePostWhere(viewerId?: string) {
  return {
    status: PostStatus.PUBLISHED,
    OR: [
      { visibility: Visibility.PUBLIC },
      ...(viewerId
        ? [{ visibility: Visibility.PRIVATE, authorId: viewerId }]
        : []),
    ],
  };
}

export const viewerRelations = (viewerId?: string) => ({
  reactions: { select: { userId: true, type: true } },
  ...(viewerId
    ? { bookmarks: { where: { userId: viewerId }, select: { userId: true } } }
    : {}),
});
