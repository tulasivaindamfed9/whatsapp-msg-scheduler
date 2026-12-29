
import { Prisma } from "../../generated/prisma/client";

import { prisma } from "../config/database";

import type {
  CreateScheduleInput,
  UpdateScheduleInput,
} from "../validators/schedule.validator";

// A consistent include object for retrieving a schedule
// together with its recipients and excluded dates.
const scheduleInclude = {
  scheduleRecipients: {
    include: {
      recipient: {
        select: {
          id: true,
          name: true,
          countryCode: true,
          phone: true,
        },
      },
    },
  },
  excludedDates: true,
} satisfies Prisma.ScheduleInclude;

// Type of a schedule returned with the relations above.
type ScheduleWithRelations = Prisma.ScheduleGetPayload<{
  include: typeof scheduleInclude;
}>;

export class ScheduleServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ScheduleServiceError";
    this.statusCode = statusCode;
  }
}

// Convert "05:30" into a Date suitable for PostgreSQL TIME.
function timeToDate(value: string): Date {
  const [hours, minutes] = value.split(":").map(Number);

  // UTC avoids accidentally changing the time based on the server timezone.
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0));
}

// Convert the Prisma Date returned for a TIME column into "05:30".
function dateToTime(value: Date): string {
  const hours = String(value.getUTCHours()).padStart(2, "0");
  const minutes = String(value.getUTCMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

// Convert YYYY-MM-DD into a Date suitable for PostgreSQL DATE.
function dateOnlyToDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

// Convert a PostgreSQL DATE value into YYYY-MM-DD.
function dateToDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

// Return a frontend-friendly schedule response.
// The join table is hidden; recipients are returned directly.
function formatSchedule(schedule: ScheduleWithRelations) {
  return {
    id: schedule.id,
    message: schedule.message,
    windowStart: dateToTime(schedule.windowStart),
    windowEnd: dateToTime(schedule.windowEnd),
    timeZone: schedule.timeZone,
    isActive: schedule.isActive,
    nextRunAt: schedule.nextRunAt,
    lastRunAt: schedule.lastRunAt,
    createdAt: schedule.createdAt,
    updatedAt: schedule.updatedAt,

    recipients: schedule.scheduleRecipients.map(
      (item) => item.recipient,
    ),

    excludedDates: schedule.excludedDates.map(
      (item) => dateToDateOnly(item.date),
    ),
  };
}

// Confirm that every selected recipient belongs to this user.
async function validateRecipientOwnership(
  userId: string,
  recipientIds: string[],
): Promise<void> {
  const recipients = await prisma.recipient.findMany({
    where: {
      userId,
      id: { in: recipientIds },
    },
    select: { id: true },
  });

  if (recipients.length !== recipientIds.length) {
    throw new ScheduleServiceError(
      "One or more selected recipients are invalid",
      400,
    );
  }
}

// Convert a Prisma unique-constraint error into a readable message.
function isForeignKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2003"
  );
}

// CREATE
export async function createSchedule(
  userId: string,
  input: CreateScheduleInput,
) {
  await validateRecipientOwnership(userId, input.recipientIds);

  try {
    const schedule = await prisma.schedule.create({
      data: {
        userId,
        message: input.message,
        windowStart: timeToDate(input.windowStart),
        windowEnd: timeToDate(input.windowEnd),
        timeZone: input.timeZone,
        isActive: input.isActive ?? true,

        // Create the schedule-recipient relationship records.
        scheduleRecipients: {
          create: input.recipientIds.map((recipientId) => ({
            recipientId,
          })),
        },

        // Store excluded dates as PostgreSQL DATE values.
        excludedDates: {
          create: input.excludedDates.map((date) => ({
            date: dateOnlyToDate(date),
          })),
        },
      },
      include: scheduleInclude,
    });

    return formatSchedule(schedule);
  } catch (error) {
    if (isForeignKeyError(error)) {
      throw new ScheduleServiceError(
        "A selected recipient is no longer available",
        400,
      );
    }

    throw error;
  }
}

// GET ALL schedules belonging to the logged-in user.
export async function getSchedules(userId: string) {
  const schedules = await prisma.schedule.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: scheduleInclude,
  });

  return schedules.map(formatSchedule);
}

// GET ONE schedule belonging to the logged-in user.
export async function getScheduleById(
  userId: string,
  scheduleId: string,
) {
  const schedule = await prisma.schedule.findFirst({
    where: {
      id: scheduleId,
      userId,
    },
    include: scheduleInclude,
  });

  if (!schedule) {
    throw new ScheduleServiceError("Schedule not found", 404);
  }

  return formatSchedule(schedule);
}

// UPDATE
export async function updateSchedule(
  userId: string,
  scheduleId: string,
  input: UpdateScheduleInput,
) {
  // First confirm that this schedule belongs to the logged-in user.
  const existingSchedule = await prisma.schedule.findFirst({
    where: {
      id: scheduleId,
      userId,
    },
  });

  if (!existingSchedule) {
    throw new ScheduleServiceError("Schedule not found", 404);
  }

  // Validate the combined time window, including unchanged values.
  const finalStart =
    input.windowStart ?? dateToTime(existingSchedule.windowStart);

  const finalEnd =
    input.windowEnd ?? dateToTime(existingSchedule.windowEnd);

  if (finalEnd <= finalStart) {
    throw new ScheduleServiceError(
      "End time must be later than start time",
      400,
    );
  }

  // Never allow a user to attach another user's recipients.
  if (input.recipientIds) {
    await validateRecipientOwnership(userId, input.recipientIds);
  }

  try {
    // All schedule and relation changes are one transaction.
    // If one operation fails, the database rolls back the others.
    const updatedSchedule = await prisma.$transaction(async (tx) => {
      const result = await tx.schedule.updateMany({
        where: {
          id: scheduleId,
          userId,
        },
        data: {
            // The worker will calculate a new nextRunAt after this update.
  nextRunAt: null,
  
          ...(input.message !== undefined && {
            message: input.message,
          }),
          ...(input.windowStart !== undefined && {
            windowStart: timeToDate(input.windowStart),
          }),
          ...(input.windowEnd !== undefined && {
            windowEnd: timeToDate(input.windowEnd),
          }),
          ...(input.timeZone !== undefined && {
            timeZone: input.timeZone,
          }),
          ...(input.isActive !== undefined && {
            isActive: input.isActive,
          }),
        },
      });

      if (result.count === 0) {
        throw new ScheduleServiceError("Schedule not found", 404);
      }

      // Replace recipients only when recipientIds was supplied.
      if (input.recipientIds !== undefined) {
        await tx.scheduleRecipient.deleteMany({
          where: { scheduleId },
        });

        await tx.scheduleRecipient.createMany({
          data: input.recipientIds.map((recipientId) => ({
            scheduleId,
            recipientId,
          })),
        });
      }

      // Replace excluded dates only when excludedDates was supplied.
      if (input.excludedDates !== undefined) {
        await tx.excludedDate.deleteMany({
          where: { scheduleId },
        });

        if (input.excludedDates.length > 0) {
          await tx.excludedDate.createMany({
            data: input.excludedDates.map((date) => ({
              scheduleId,
              date: dateOnlyToDate(date),
            })),
          });
        }
      }

      return tx.schedule.findFirst({
        where: {
          id: scheduleId,
          userId,
        },
        include: scheduleInclude,
      });
    });

    if (!updatedSchedule) {
      throw new ScheduleServiceError("Schedule not found", 404);
    }

    return formatSchedule(updatedSchedule);
  } catch (error) {
    if (error instanceof ScheduleServiceError) {
      throw error;
    }

    if (isForeignKeyError(error)) {
      throw new ScheduleServiceError(
        "A selected recipient is no longer available",
        400,
      );
    }

    throw error;
  }
}

// DELETE
export async function deleteSchedule(
  userId: string,
  scheduleId: string,
): Promise<void> {
  const result = await prisma.schedule.deleteMany({
    where: {
      id: scheduleId,
      userId,
    },
  });

  if (result.count === 0) {
    throw new ScheduleServiceError("Schedule not found", 404);
  }

  // Related schedule-recipient and excluded-date records are removed
  // by the database cascade rules. Message history is preserved.
}
