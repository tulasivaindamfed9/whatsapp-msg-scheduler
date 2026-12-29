import { prisma } from "../config/database";

// Meta delivery status types.
type WhatsAppStatus =
  | "sent"
  | "delivered"
  | "read"
  | "failed";

// Convert Meta status into our database status.
const statusMap: Record<
  WhatsAppStatus,
  "SENT" | "DELIVERED" | "READ" | "FAILED"
> = {
  sent: "SENT",
  delivered: "DELIVERED",
  read: "READ",
  failed: "FAILED",
};

// Status order prevents an older notification
// from overwriting a newer status.
const statusOrder = {
  ACCEPTED: 1,
  SENT: 2,
  DELIVERED: 3,
  READ: 4,
} as const;

interface WhatsAppStatusUpdate {
  id: string;
  status: string;
  timestamp?: string;
  errors?: {
    title?: string;
    message?: string;
    error_data?: {
      details?: string;
    };
  }[];
}

// Update one message using Meta's message ID.
export async function updateMessageStatus(
  update: WhatsAppStatusUpdate
) {
  const newStatus = statusMap[
    update.status as WhatsAppStatus
  ];

  // Ignore unsupported status values.
  if (!newStatus) {
    return;
  }

  // Find the message using the ID returned by Meta.
  const history = await prisma.messageHistory.findUnique({
    where: {
      providerMessageId: update.id,
    },
  });

  // Ignore notifications that don't match our records.
  if (!history) {
    console.log("Message history not found:", update.id);
    return;
  }

  // Don't allow older status notifications to overwrite
  // newer delivery statuses.
  if (newStatus !== "FAILED") {
    const currentStatus =
      history.status as keyof typeof statusOrder;

    const currentOrder =
      statusOrder[currentStatus as keyof typeof statusOrder] ?? 0;

    const newOrder = statusOrder[newStatus];

    if (newOrder < currentOrder) {
      return;
    }
  }

  // Convert Meta's Unix timestamp into a JavaScript Date.
  const eventDate = update.timestamp
    ? new Date(Number(update.timestamp) * 1000)
    : new Date();

  // Save the failure reason if the message failed.
  const errorMessage =
    update.errors?.[0]?.error_data?.details ||
    update.errors?.[0]?.message ||
    update.errors?.[0]?.title ||
    null;

  await prisma.messageHistory.update({
    where: {
      id: history.id,
    },

    data: {
      status: newStatus,

      // Save the sent timestamp when Meta confirms SENT.
      ...(newStatus === "SENT" && {
        sentAt: eventDate,
      }),

      // Save an error message only for failed deliveries.
      ...(newStatus === "FAILED" && {
        errorMessage,
      }),
    },
  });

  console.log(
    `Message ${history.id} updated to ${newStatus}`
  );
}