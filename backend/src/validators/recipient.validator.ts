
import { z } from "zod";

// Normalize a phone number by removing common formatting characters.
const normalizePhone = (value: string) =>
  value.replace(/[\s()-]/g, "");

// Validates a country code such as +91 or +1.
const countryCodeSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{0,3}$/, "Enter a valid country code");

// Validates and normalizes a national phone number.
const phoneSchema = z
  .string()
  .trim()
  .refine(
    (value) => /^\d{4,15}$/.test(normalizePhone(value)),
    "Enter a valid phone number",
  )
  .transform(normalizePhone);

// Validates data when creating a recipient.
export const createRecipientSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(100, "Name cannot exceed 100 characters"),

    countryCode: countryCodeSchema,
    phone: phoneSchema,
  })
  .refine(
    (data) =>
      data.countryCode.slice(1).length + data.phone.length <= 15,
    {
      message: "International phone number cannot exceed 15 digits",
      path: ["phone"],
    },
  );

// Validates data when updating a recipient.
export const updateRecipientSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(100, "Name cannot exceed 100 characters")
      .optional(),

    countryCode: countryCodeSchema.optional(),
    phone: phoneSchema.optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update",
  );

// Validates recipient IDs received through URL parameters.
export const recipientIdSchema = z.string().uuid();

// Reusable TypeScript types inferred from our schemas.
export type CreateRecipientInput = z.infer<
  typeof createRecipientSchema
>;

export type UpdateRecipientInput = z.infer<
  typeof updateRecipientSchema
>;
