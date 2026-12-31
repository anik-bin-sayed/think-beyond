ALTER TABLE "Comment" ADD COLUMN "deletedAt" TIMESTAMP(3);

ALTER TABLE "ModerationAction"
ADD COLUMN "targetType" TEXT NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN "metadata" JSONB;

CREATE TABLE "UserActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "type" TEXT NOT NULL,
    "targetId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserActivity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Comment_deletedAt_createdAt_idx" ON "Comment"("deletedAt", "createdAt");
CREATE INDEX "UserActivity_userId_createdAt_idx" ON "UserActivity"("userId", "createdAt");
CREATE INDEX "UserActivity_type_createdAt_idx" ON "UserActivity"("type", "createdAt");

ALTER TABLE "UserActivity" ADD CONSTRAINT "UserActivity_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
