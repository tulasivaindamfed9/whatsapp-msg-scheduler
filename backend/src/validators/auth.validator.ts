
import { z } from "zod";

// Defines the rules that registration data must follow.
export const registerSchema = z.object({
  // Name must contain between 2 and 100 characters.
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),

  // Email must be valid and is converted to lowercase.
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255, "Email cannot exceed 255 characters")
    .transform((value) => value.toLowerCase()),

  // Password must contain at least 8 characters.
  // bcrypt supports a maximum input size of 72 bytes.
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password cannot exceed 72 bytes",
    ),
});

// Creates a TypeScript type directly from our validation schema.
export type RegisterInput = z.infer<typeof registerSchema>;
// instead of manually defining the RegisterInput type, we can infer it from the registerSchema using z.infer.
//  This ensures that our input type always matches the validation rules defined in the registerSchema.


// Validation rules for existing users logging in.
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255, "Email cannot exceed 255 characters")
    .transform((value) => value.toLowerCase()),

  // We only check that a password was provided here.
  // The service will verify whether it is correct.
  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Invalid password",
    ),
});

// TypeScript type inferred from the login schema.
export type LoginInput = z.infer<typeof loginSchema>;