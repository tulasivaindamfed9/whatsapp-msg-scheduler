
import type { Request, Response } from "express";

import { registerSchema ,loginSchema} from "../validators/auth.validator";

import {
  AuthServiceError,
  registerUser,
  loginUser,
  getCurrentUser,
} from "../services/auth.service";

// Handles POST /api/auth/register.
export async function register(
  req: Request,
  res: Response,
): Promise<void> {
  // Validate(from auth.validator.ts file) the data received from the frontend.
  const validation = registerSchema.safeParse(req.body);

  // Return validation errors if the data is invalid.
  if (!validation.success) {
    res.status(400).json({
      message: "Validation failed",
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return;
  }

  try {
    // Pass validated data to the registration service.
    const user = await registerUser(validation.data);

    // Return the newly created user.
    res.status(201).json({
      message: "Registration successful",
      user,
    });
  } catch (error) {
    // Handle expected registration errors.
    if (error instanceof AuthServiceError) {
      res.status(error.statusCode).json({
        message: error.message,
      });

      return;
    }

    // Log unexpected errors on the backend.
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Something went wrong. Please try again later.",
    });
  }
}



// Handles POST /api/auth/login.
export async function login(
  req: Request,
  res: Response,
): Promise<void> {
  // Validate incoming login data.
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Validation failed",
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });

    return;
  }

  try {
    // Verify credentials and generate an authentication token.
    const result = await loginUser(validation.data);

    res.status(200).json({
      message: "Login successful",
      user: result.user,
      token: result.token,
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      res.status(error.statusCode).json({
        message: error.message,
      });

      return;
    }

    console.error("Login error:", error);

    res.status(500).json({
      message: "Something went wrong. Please try again later.",
    });
  }
}



// Handles GET /api/auth/me.
export async function getMe(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    // The authentication middleware has already verified the token.
    const userId = req.user!.id;

    const user = await getCurrentUser(userId);

    res.status(200).json({
      message: "Authenticated user retrieved successfully",
      user,
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      res.status(error.statusCode).json({
        message: error.message,
      });

      return;
    }

    console.error("Get current user error:", error);

    res.status(500).json({
      message: "Something went wrong. Please try again later.",
    });
  }
}
