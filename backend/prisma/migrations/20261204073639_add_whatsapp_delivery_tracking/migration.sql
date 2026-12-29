/*
  Warnings:

  - A unique constraint covering the columns `[provider_message_id]` on the table `message_history` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MessageStatus" ADD VALUE 'ACCEPTED';
ALTER TYPE "MessageStatus" ADD VALUE 'DELIVERED';
ALTER TYPE "MessageStatus" ADD VALUE 'READ';

-- AlterTable
ALTER TABLE "message_history" ADD COLUMN     "provider_message_id" VARCHAR(255);

-- CreateIndex
CREATE UNIQUE INDEX "message_history_provider_message_id_key" ON "message_history"("provider_message_id");
