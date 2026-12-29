
import { z } from "zod";

// Validate a 24-hour time such as "05:00" or "17:30".
const timeSchema = z
  .string()
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    "Time must be in HH:mm format",
  );

// Check that a date is a real calendar date, not just a matching string.
const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Enter a valid calendar date");

// Validate an IANA timezone such as Asia/Kolkata.
const timeZoneSchema = z
  .string()
  .trim()
  .min(1, "Timezone is required")
  .max(64, "Timezone is too long")
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: value,
      });
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid timezone");

// A schedule must have at least one unique recipient.
const recipientIdsSchema = z
  .array(z.string().uuid("Invalid recipient ID"))
  .min(1, "Select at least one recipient")
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Duplicate recipient IDs are not allowed",
  );

// Shared fields used by create and update operations.
const scheduleFields = {
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(4096, "Message cannot exceed 4096 characters"),

  recipientIds: recipientIdsSchema,

  windowStart: timeSchema,

  windowEnd: timeSchema,

  timeZone: timeZoneSchema,

  excludedDates: z.array(dateOnlySchema),
};

// Create requires all essential fields.
export const createScheduleSchema = z
  .object({
    ...scheduleFields,
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => data.windowEnd > data.windowStart,
    {
      message: "End time must be later than start time",
      path: ["windowEnd"],
    },
  );

// Update accepts only the fields that need changing.
export const updateScheduleSchema = z
  .object({
    ...scheduleFields,
    isActive: z.boolean().optional(),
  })
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );

export const scheduleIdSchema = z.string().uuid();

export type CreateScheduleInput = z.infer<
  typeof createScheduleSchema
>;

export type UpdateScheduleInput = z.infer<
  typeof updateScheduleSchema
>;
