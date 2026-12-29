
import { z } from "zod";

// Only these four statuses are allowed.
const messageStatusValues = [
  "PENDING",
  "PROCESSING",
  "ACCEPTED",
  "SENT",
  "DELIVERED",
  "READ",
  "FAILED",
  "SKIPPED",
] as const;

const messageStatusSchema = z.enum(messageStatusValues);

// Validate pagination and optional status filter.
export const historyQuerySchema = z.object({
  status: messageStatusSchema.optional(),

  // Page numbers start at 1.
  page: z.coerce.number().int().min(1).default(1),

  // Limit the maximum number of records returned per request.
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

// Validate a history record UUID.
export const historyIdSchema = z.string().uuid();

export type HistoryQuery = z.infer<typeof historyQuerySchema>;
