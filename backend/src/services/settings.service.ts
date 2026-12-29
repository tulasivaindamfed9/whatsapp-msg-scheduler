
import { prisma } from "../config/database";

import type {
  UpdateSettingsInput,
} from "../validators/settings.validator";

export class SettingsServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "SettingsServiceError";
    this.statusCode = statusCode;
  }
}

// Convert "05:30" into a Date for PostgreSQL TIME.
function timeToDate(value: string): Date {
  const [hours, minutes] = value.split(":").map(Number);

  // Use UTC so the server's local timezone does not change the time.
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0));
}

// Convert a Prisma TIME value into "05:30".
function dateToTime(value: Date): string {
  const hours = String(value.getUTCHours()).padStart(2, "0");
  const minutes = String(value.getUTCMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

// Keep the API response consistent and avoid exposing database internals.
function formatSettings(settings: {
  userId: string;
  country: string;
  state: string | null;
   countryCode: string;
stateCode:string | null;
  timeZone: string;
  windowStart: Date;
  windowEnd: Date;
  skipHolidays: boolean;
  theme: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    userId: settings.userId,
    country: settings.country,
    state: settings.state,
     countryCode: settings.countryCode,
stateCode: settings.stateCode,
    timeZone: settings.timeZone,
    windowStart: dateToTime(settings.windowStart),
    windowEnd: dateToTime(settings.windowEnd),
    skipHolidays: settings.skipHolidays,
    theme: settings.theme,
    createdAt: settings.createdAt,
    updatedAt: settings.updatedAt,
  };
}

// Create default settings if the user does not have settings yet.
// If settings already exist, leave them unchanged.
export async function getUserSettings(userId: string) {
  const settings = await prisma.userSettings.upsert({
    where: { userId },
//    upsert combines two operations:
// - If a record exists, update it.
// - If a record does not exist, create it.
    // Do not overwrite existing preferences during a GET request.
    update: {},

    create: {
      userId,
      country: "India",
       countryCode: "IN",
      state: "Andhra Pradesh",
        stateCode: "AP",
      timeZone: "Asia/Kolkata",
      windowStart: timeToDate("05:00"),
      windowEnd: timeToDate("05:30"),
      skipHolidays: true,
      theme: "light",
    },
  });

  return formatSettings(settings);
}

// Update only the settings supplied by the user.
export async function updateUserSettings(
  userId: string,
  input: UpdateSettingsInput,
) {
  // Make sure default settings exist before updating.
  const existingSettings = await getUserSettings(userId);

  // Validate the final window, including values that were not changed.
  const finalStart = input.windowStart ?? existingSettings.windowStart;
  const finalEnd = input.windowEnd ?? existingSettings.windowEnd;

  if (finalEnd <= finalStart) {
    throw new SettingsServiceError(
      "End time must be later than start time",
      400,
    );
  }

  const settings = await prisma.userSettings.update({
    where: { userId },
    data: {
      ...(input.country !== undefined && {
        country: input.country,
      }),

      ...(input.state !== undefined && {
        state: input.state,
      }),

      ...(input.countryCode !== undefined && {
  countryCode: input.countryCode,
}),

...(input.stateCode !== undefined && {
  stateCode: input.stateCode,
}),

      ...(input.timeZone !== undefined && {
        timeZone: input.timeZone,
      }),

      ...(input.windowStart !== undefined && {
        windowStart: timeToDate(input.windowStart),
      }),

      ...(input.windowEnd !== undefined && {
        windowEnd: timeToDate(input.windowEnd),
      }),

      ...(input.skipHolidays !== undefined && {
        skipHolidays: input.skipHolidays,
      }),

      ...(input.theme !== undefined && {
        theme: input.theme,
      }),
    },
  });

  // Country and holiday preference changes can affect the next
// eligible sending date, so ask the worker to recalculate.
const holidaySettingsChanged =
  input.countryCode !== undefined ||
  input.stateCode !== undefined ||
  input.skipHolidays !== undefined;

if (holidaySettingsChanged) {
  await prisma.schedule.updateMany({
    where: {
      userId,
      isActive: true,
    },
    data: {
      nextRunAt: null,
    },
  });
}

  return formatSettings(settings);
}

