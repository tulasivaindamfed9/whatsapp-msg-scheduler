
import Holidays from "date-holidays";

interface HolidayCalendarInput {
  countryCode: string;
  stateCode: string | null;
  timeZone: string;
}

// Return public holiday dates in YYYY-MM-DD format.
export function getPublicHolidayDates(
  input: HolidayCalendarInput,
  years: number[],
): string[] {
  // Initialize the holiday calendar for the user's country and state.
  const holidays = input.stateCode
    ? new Holidays(input.countryCode, input.stateCode, {
        timezone: input.timeZone,
        types: ["public"],
      })
    : new Holidays(input.countryCode, {
        timezone: input.timeZone,
        types: ["public"],
      });

  const holidayDates = new Set<string>();

  // Load holidays for every requested year.
  for (const year of years) {
    const yearlyHolidays = holidays.getHolidays(year);

    for (const holiday of yearlyHolidays) {
      // The package provides the holiday's local calendar date.
      holidayDates.add(holiday.date.slice(0, 10));
    }
  }

  return [...holidayDates];
}
