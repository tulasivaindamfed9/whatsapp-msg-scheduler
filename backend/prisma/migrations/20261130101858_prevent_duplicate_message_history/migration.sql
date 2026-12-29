/*
  Warnings:

  - A unique constraint covering the columns `[schedule_id,recipient_id,scheduled_for]` on the table `message_history` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "message_history_schedule_id_recipient_id_scheduled_for_key" ON "message_history"("schedule_id", "recipient_id", "scheduled_for");
