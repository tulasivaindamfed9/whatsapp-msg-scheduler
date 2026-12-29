// The due-schedule worker creates PENDING message-history records.
import { DateTime } from "luxon";

import { prisma } from "../config/database";
import { calculateNextRunAt } from "../utils/schedule-time";
import { getPublicHolidayDates } from "../utils/holiday-calendar";

// Check for due schedules every 15 seconds.
const CHECK_INTERVAL_MS = 15 * 1000;

// Prevent overlapping checks inside this backend process.
let isRunning = false;

async function processDueSchedules(): Promise<void> {
  if (isRunning) return;

  isRunning = true;

  try {
    const now = new Date();

    // Find active schedules whose sending time has arrived.
    const schedules = await prisma.schedule.findMany({
      where: {
        isActive: true,
        nextRunAt: {
          lte: now,
        },
      },
      include: {
        excludedDates: {
          select: {
            date: true,
          },
        },
        user: {
          select: {
            userSettings: true,
          },
        },
      },
    });

    for (const schedule of schedules) {
      try {
        const dueAt = schedule.nextRunAt;

        if (!dueAt) continue;

        // Read the user's holiday preferences.
        const settings = schedule.user.userSettings;

        const skipHolidays = settings?.skipHolidays ?? true;
        const countryCode = settings?.countryCode ?? "IN";
        const stateCode = settings?.stateCode ?? null;

        // Determine the current year in the schedule's timezone.
        const currentLocalTime = DateTime.now().setZone(
          schedule.timeZone,
        );

        if (!currentLocalTime.isValid) {
          throw new Error(
            `Invalid timezone: ${schedule.timeZone}`,
          );
        }

        const currentYear = currentLocalTime.year;

        // Retrieve public holidays if the user enabled this option.
        let holidayDates: string[] = [];

        if (skipHolidays) {
          holidayDates = getPublicHolidayDates(
            {
              countryCode,
              stateCode,
              timeZone: schedule.timeZone,
            },
            [currentYear, currentYear + 1],
          );
        }

        // Calculate the next eligible sending time.
        // We start after today's sending window so that a delayed
        // worker does not schedule a second message on the same day.
        const endHour = schedule.windowEnd.getUTCHours();
        const endMinute = schedule.windowEnd.getUTCMinutes();

        const afterCurrentWindow = currentLocalTime.set({
          hour: endHour,
          minute: endMinute,
          second: 59,
          millisecond: 999,
        });

        const nextRunAt = calculateNextRunAt(
          {
            windowStart: schedule.windowStart,
            windowEnd: schedule.windowEnd,
            timeZone: schedule.timeZone,
            excludedDates: schedule.excludedDates.map(
              (item) => item.date,
            ),
            holidayDates,
          },
          afterCurrentWindow.toJSDate(),
        );

        // Process the schedule and create its history records
        // inside one database transaction.
       const wasProcessed =  await prisma.$transaction(async (tx) => {
          // Atomically claim this scheduled occurrence.
          // Only one worker can successfully update this exact
          // nextRunAt value.
          const claim = await tx.schedule.updateMany({
            where: {
              id: schedule.id,
              isActive: true,
              nextRunAt: dueAt,
            },
            data: {
              lastRunAt: dueAt,
              nextRunAt,
            },
          });

          // Another worker may already have processed it.
          if (claim.count !== 1) return false;

          // Get the schedule's current recipients from the database.
          const scheduleRecipients =
            await tx.scheduleRecipient.findMany({
              where: {
                scheduleId: schedule.id,
              },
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
            });

          // Create one pending history record per recipient.
          const historyRecords = scheduleRecipients.map(
            (item) => ({
              userId: schedule.userId,
              scheduleId: schedule.id,
              recipientId: item.recipient.id,
              message: schedule.message,
              recipientName: item.recipient.name,
              // recipientPhone: item.recipient.phone, it is sending only the ph no. without adding country code
              
                // Combine country code and phone number.
    // Example: 91 + 9876543210 = 919876543210
    recipientPhone: `${item.recipient.countryCode}${item.recipient.phone}`
      .replace(/\D/g, ""),
              scheduledFor: dueAt,
              status: "PENDING" as const,
            }),
          );

          if (historyRecords.length > 0) {
            await tx.messageHistory.createMany({
              data: historyRecords,
              skipDuplicates: true,
            });
          }
          return true;
        });

       if (wasProcessed) {
  console.log(
    `Processed due schedule: ${schedule.id}`,
  );
}
      } catch (error) {
        console.error(
          `Failed to process schedule ${schedule.id}:`,
          error,
        );
      }
    }
  } catch (error) {
    console.error("Due schedule worker error:", error);
  } finally {
    isRunning = false;
  }
}

// Start the worker and return a function to stop it.
export function startDueScheduleWorker(): () => void {
  console.log("Due schedule worker started.");

  // Check immediately when the server starts.
  void processDueSchedules();

  const interval = setInterval(() => {
    void processDueSchedules();
  }, CHECK_INTERVAL_MS);

  return () => {
    clearInterval(interval);
    console.log("Due schedule worker stopped.");
  };
}
