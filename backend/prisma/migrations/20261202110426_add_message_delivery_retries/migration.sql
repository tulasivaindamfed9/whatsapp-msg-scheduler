-- AlterEnum
ALTER TYPE "MessageStatus" ADD VALUE 'PROCESSING';

-- AlterTable
ALTER TABLE "message_history" ADD COLUMN     "attempt_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "last_attempt_at" TIMESTAMPTZ(3),
ADD COLUMN     "locked_at" TIMESTAMPTZ(3),
ADD COLUMN     "next_attempt_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "message_history_status_next_attempt_at_idx" ON "message_history"("status", "next_attempt_at");

-- CreateIndex
CREATE INDEX "message_history_status_locked_at_idx" ON "message_history"("status", "locked_at");
