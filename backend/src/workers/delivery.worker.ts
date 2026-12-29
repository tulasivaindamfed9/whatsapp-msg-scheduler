// This worker checks for pending messages every 10 seconds.
import { prisma } from "../config/database";

import {
  sendWhatsAppTemplateMessage,
  WhatsAppApiError,
} from "../providers/whatsapp-cloud.provider";

// Maximum number of attempts for one message.
const MAX_ATTEMPTS = 3;

// Retry delays: 1 minute, then 5 minutes.
const RETRY_DELAYS = [1, 5];

// If a worker crashes, release messages stuck in PROCESSING.
const LOCK_TIMEOUT_MINUTES = 5;

let timer: NodeJS.Timeout | undefined;
let isRunning = false;

// Find one pending message and claim it.
// Only one worker can successfully claim a particular message.

// Find and claim one pending message using PostgreSQL time.
// This avoids JavaScript timezone conversion problems.
async function claimNextMessage() {
  // PostgreSQL selects and claims the message in one atomic query.
  const claimedMessages = await prisma.$queryRaw<{ id: string }[]>`
    WITH next_message AS (
      SELECT id
      FROM message_history
      WHERE status = 'PENDING'
        AND (
          next_attempt_at IS NULL
          OR next_attempt_at <= NOW()
        )
      ORDER BY created_at ASC
      FOR UPDATE SKIP LOCKED
      LIMIT 1
    )
    UPDATE message_history AS mh
    SET
      status = 'PROCESSING',
      attempt_count = mh.attempt_count + 1,
      locked_at = NOW(),
      last_attempt_at = NOW()
    FROM next_message
    WHERE mh.id = next_message.id
    RETURNING mh.id;
  `;

  // No eligible message was found.
  if (claimedMessages.length === 0) {
    return null;
  }

  // Get the complete message details.
  return prisma.messageHistory.findUnique({
    where: {
      id: claimedMessages[0].id,
    },
  });
}


// Release messages left locked by a crashed worker.
async function releaseStuckMessages() {
  const staleTime = new Date(
    Date.now() - LOCK_TIMEOUT_MINUTES * 60 * 1000
  );

  await prisma.messageHistory.updateMany({
    where: {
      status: "PROCESSING",
      lockedAt: {
        lt: staleTime,
      },
    },

    data: {
      status: "PENDING",
      lockedAt: null,
      nextAttemptAt: new Date(),
    },
  });
}

// Update the message when Meta or the network returns an error.
async function handleDeliveryFailure(
  messageId: string,
  attemptCount: number,
  error: unknown
) {
  const retryable =
    error instanceof WhatsAppApiError
      ? error.retryable
      : true;

  const errorMessage =
    error instanceof Error
      ? error.message
      : "Unknown delivery error";

  if (!retryable || attemptCount >= MAX_ATTEMPTS) {
    await prisma.messageHistory.update({
      where: { id: messageId },

      data: {
        status: "FAILED",
        errorMessage,
        lockedAt: null,
        nextAttemptAt: null,
      },
    });

    return;
  }

  const delayMinutes = RETRY_DELAYS[attemptCount - 1];

  const nextAttemptAt = new Date(
    Date.now() + delayMinutes * 60 * 1000
  );

  await prisma.messageHistory.update({
    where: { id: messageId },

    data: {
      status: "PENDING",
      errorMessage,
      lockedAt: null,
      nextAttemptAt,
    },
  });
}

// Send one message.
async function processNextMessage() {
   console.log("Checking for pending messages...");
  const message = await claimNextMessage();



  if (!message) {
    console.log("No pending messages found.");
    return;
  }

  try {
    const providerMessageId =
      await sendWhatsAppTemplateMessage(
        message.recipientPhone,
        message.message
      );
console.log("Meta Provider Message ID:", providerMessageId);

    // Meta accepted the request.
    await prisma.messageHistory.update({
      where: {
        id: message.id,
      },

      data: {
        status: "ACCEPTED",
        providerMessageId,
        errorMessage: null,
        lockedAt: null,
        nextAttemptAt: null,
      },
    });

   // Temporary debugging log.
console.log("Message saved in database:", {
  id: message.id,
  providerMessageId,
});
  } catch (error) {
    console.error(
      `Message delivery failed: ${message.id}`,
      error instanceof Error ? error.message : error
    );

    await handleDeliveryFailure(
      message.id,
      message.attemptCount,
      error
    );
  }
}

// Run the worker periodically.
async function runWorker() {
  if (isRunning) {
    return;
  }

  isRunning = true;

  try {
    await releaseStuckMessages();
    await processNextMessage();
  } catch (error) {
    console.error("Delivery worker error:", error);
  } finally {
    isRunning = false;
  }
}

export function startDeliveryWorker() {
  console.log("Delivery worker started.");

  void runWorker();

  timer = setInterval(() => {
    void runWorker();
  }, 10_000);

  return stopDeliveryWorker;
}

export function stopDeliveryWorker() {
  if (timer) {
    clearInterval(timer);
    timer = undefined;
  }

  console.log("Delivery worker stopped.");
}