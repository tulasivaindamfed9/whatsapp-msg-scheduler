// This worker is responsible for initializing the next run times of active schedules 
// that don't have a calculated next run time yet.
//  It runs in the background and checks for such schedules at regular intervals.

import { prisma } from "../config/database";
import { DateTime } from "luxon";

import { calculateNextRunAt } from "../utils/schedule-time";
import { getPublicHolidayDates } from "../utils/holiday-calendar";

const CHECK_INTERVAL_MS = 60 * 1000;

let isRunning = false;

async function initializeScheduleTimes(): Promise<void> {
  if (isRunning) {
    return;
  }

  isRunning = true;

  try {
    // Get active schedules that still need a next execution time.
    const schedules = await prisma.schedule.findMany({
      where: {
        isActive: true,
        nextRunAt: null,
      },
      include: {
        excludedDates: {
          select: {
            date: true,
          },
        },

        // Retrieve the settings belonging to the schedule's user.
        user: {
          select: {
            userSettings: true,
          },
        },
      },
    });

    for (const schedule of schedules) {
      try {
        const settings = schedule.user.userSettings;

        // Use defaults if the user has not created settings yet.
        const skipHolidays = settings?.skipHolidays ?? true;
        const countryCode = settings?.countryCode ?? "IN";
        const stateCode = settings?.stateCode ?? null;

        // Get the current year in this schedule's timezone.
        const currentYear = DateTime.now()
  .setZone(schedule.timeZone)
  .year;

        let holidayDates: string[] = [];

        // Only load holidays when the user wants to skip them.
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

        // Calculate the next valid sending time.
        const nextRunAt = calculateNextRunAt({
          windowStart: schedule.windowStart,
          windowEnd: schedule.windowEnd,
          timeZone: schedule.timeZone,
          excludedDates: schedule.excludedDates.map(
            (item) => item.date,
          ),
          holidayDates,
        });

        // Update only if the schedule is still active and
        // another worker has not already initialized it.
        const result = await prisma.schedule.updateMany({
          where: {
            id: schedule.id,
            isActive: true,
            nextRunAt: null,
          },
          data: {
            nextRunAt,
          },
        });

        if (result.count === 1) {
          console.log(
            `Next run initialized for schedule ${schedule.id}: ${nextRunAt.toISOString()}`,
          );
        }
      } catch (error) {
        console.error(
          `Failed to initialize schedule ${schedule.id}:`,
          error,
        );
      }
    }
  } catch (error) {
    console.error("Schedule worker error:", error);
  } finally {
    isRunning = false;
  }
}

export function startScheduleWorker(): () => void {
  console.log("Schedule worker started.");

  void initializeScheduleTimes();

  const interval = setInterval(() => {
    void initializeScheduleTimes();
  }, CHECK_INTERVAL_MS);

  return () => {
    clearInterval(interval);
    console.log("Schedule worker stopped.");
  };
}
