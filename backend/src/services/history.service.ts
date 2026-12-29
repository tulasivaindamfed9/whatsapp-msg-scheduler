
import { prisma } from "../config/database";

import type { HistoryQuery } from "../validators/history.validator";

// Known history status values from our Prisma enum.
type HistoryStatus =
  | "PENDING"
  | "SENT"
  | "FAILED"
  | "SKIPPED";

export class HistoryServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "HistoryServiceError";
    this.statusCode = statusCode;
  }
}

// Fields that are safe and useful to return to the frontend.
const historySelect = {
  id: true,
  scheduleId: true,
  recipientId: true,
  message: true,
  recipientName: true,
  recipientPhone: true,
  scheduledFor: true,
  status: true,
  sentAt: true,
  errorMessage: true,
  createdAt: true,
} as const;;

// GET history with optional status filter and pagination.
export async function getMessageHistory(
  userId: string,
  query: HistoryQuery,
) {
  const { status, page, limit } = query;

  // Calculate how many records should be skipped.
  // Example: page 2 with limit 10 means skip the first 10.
  const skip = (page - 1) * limit;

  // Build a filter that always restricts results to this user.
  const where = {
    userId,
    ...(status && {
      status: status as HistoryStatus,
    }),
  };

  // Retrieve the records and total count.
  const [history, total] = await Promise.all([
    prisma.messageHistory.findMany({
      where,
      select: historySelect,
      orderBy: [
        { scheduledFor: "desc" },
        { createdAt: "desc" },
      ],
      skip,
      take: limit,
    }),

    prisma.messageHistory.count({
      where,
    }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    history,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

// GET one history record.
// The userId condition prevents access to another user's record.
export async function getMessageHistoryById(
  userId: string,
  historyId: string,
) {
  const history = await prisma.messageHistory.findFirst({
    where: {
      id: historyId,
      userId,
    },
    select: historySelect,
  });

  if (!history) {
    throw new HistoryServiceError(
      "History record not found",
      404,
    );
  }

  return history;
}
