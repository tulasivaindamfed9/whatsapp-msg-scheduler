
import { z } from "zod";

// Validate a time in 24-hour HH:mm format.
const timeSchema = z.string().regex(
  /^([01]\d|2[0-3]):[0-5]\d$/,
  "Time must be in HH:mm format",
);

// Check that the timezone is a valid IANA timezone.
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

// These are the settings a user can change.
export const updateSettingsSchema = z
  .object({
    country: z
      .string()
      .trim()
      .min(1, "Country is required")
      .max(100, "Country name is too long")
      .optional(),

    // null allows the user to clear their selected state.
    state: z
      .string()
      .trim()
      .min(1, "State cannot be empty")
      .max(100, "State name is too long")
      .nullable()
      .optional(),

    
  countryCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, "Country code must contain two letters")
    .transform((value) => value.toUpperCase()),

  stateCode: z
    .string()
    .trim()
    .max(10, "State code is too long")
    .regex(/^[A-Za-z0-9]*$/, "Invalid state code")
    .transform((value) => value.toUpperCase())
    .nullable(),
  

    timeZone: timeZoneSchema.optional(),

    windowStart: timeSchema.optional(),

    windowEnd: timeSchema.optional(),

    skipHolidays: z.boolean().optional(),

    theme: z.enum(["light", "dark"]).optional(),
  })
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one setting to update",
  );

export type UpdateSettingsInput = z.infer<
  typeof updateSettingsSchema
>;
