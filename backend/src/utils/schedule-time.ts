
import { DateTime } from "luxon";

interface NextRunInput {
  windowStart: Date;
  windowEnd: Date;
  timeZone: string;
  excludedDates: Date[];

    // Additional dates that must be skipped, such as public holidays.
  holidayDates?: string[];
}

// Convert Prisma's Date representation of a TIME column to minutes.
// Example: 05:30 becomes 330.
function getMinutesFromTime(value: Date): number {
  return value.getUTCHours() * 60 + value.getUTCMinutes();
}

// Calculate the next valid sending time in the schedule's timezone.
export function calculateNextRunAt(
  input: NextRunInput,
  from: Date = new Date(),
): Date {
  const startMinute = getMinutesFromTime(input.windowStart);
  const endMinute = getMinutesFromTime(input.windowEnd);

  // for checking
  console.log("Schedule time calculation details:", {
  windowStart: input.windowStart,
  windowEnd: input.windowEnd,
  startMinute,
  endMinute,
  timeZone: input.timeZone,
  excludedDates: input.excludedDates,
  holidayDates: input.holidayDates,
  from,
});

  const now = DateTime.fromJSDate(from, {
    zone: input.timeZone,
  });

  if (!now.isValid) {
    throw new Error(`Invalid timezone: ${input.timeZone}`);
  }

  // Convert excluded database dates into YYYY-MM-DD strings.
  const excludedDateSet = new Set([
  ...input.excludedDates.map((date) =>
    date.toISOString().slice(0, 10),
  ),

  ...(input.holidayDates ?? []),
]);

  // Look ahead for a valid sending date.
  for (let dayOffset = 0; dayOffset < 366; dayOffset++) {
    const targetDate = now.plus({ days: dayOffset }).startOf("day");

    const dateKey = targetDate.toISODate();

    if (!dateKey || excludedDateSet.has(dateKey)) {
      continue;
    }

    // On today, don't choose a time that has already passed.
    const earliestMinute =
      dayOffset === 0
        ? Math.max(
            startMinute,
            now.hour * 60 + now.minute + 1,
          )
        : startMinute;

    // Collect valid minutes in the configured sending window.
    // This also avoids nonexistent local times during DST changes.
    const availableTimes: DateTime[] = [];

    for (
      let minute = earliestMinute;
      minute <= endMinute;
      minute++
    ) {
      const candidate = targetDate.set({
        hour: Math.floor(minute / 60),
        minute: minute % 60,
        second: 0,
        millisecond: 0,
      });

      // for checking
      if (dayOffset <= 1 && minute === startMinute) {
  console.log("First candidate check:", {
    dayOffset,
    now: now.toISO(),
    targetDate: targetDate.toISO(),
    dateKey,
    candidate: candidate.toISO(),
    candidateIsValid: candidate.isValid,
    candidateZone: candidate.zoneName,
    candidateTimestamp: candidate.toMillis(),
    fromTimestamp: from.getTime(),
    isAfterNow: candidate.toMillis() > from.getTime(),
    excluded: excludedDateSet.has(dateKey ?? ""),
  });
}

      if (
        candidate.isValid &&
        candidate.hour === Math.floor(minute / 60) &&
        candidate.minute === minute % 60 &&
        candidate.toMillis() > from.getTime()
      ) {
        availableTimes.push(candidate);
      }
    }

    if (availableTimes.length > 0) {
      // Randomly select one available minute in the sending window.
      const randomIndex = Math.floor(
        Math.random() * availableTimes.length,
      );

      return availableTimes[randomIndex].toUTC().toJSDate();
    }
  }

  throw new Error(
    "Could not find a valid sending time in the next 365 days",
  );
}
