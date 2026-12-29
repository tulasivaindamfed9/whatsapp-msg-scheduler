
import { z } from "zod";

// Meta expects the phone number with country code,
// using digits only, without +, spaces or hyphens.
export const testWhatsAppSchema = z.object({
  recipientPhone: z
    .string()
    .trim()
    .regex(
      /^\d{8,15}$/,
      "Enter a valid phone number with country code and digits only. No special characters, spaces, or hyphens."
    ),
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(4096, "Message cannot exceed 4096 characters."
),

});
