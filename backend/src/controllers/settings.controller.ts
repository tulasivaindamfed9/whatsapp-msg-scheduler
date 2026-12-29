
import type { Request, Response } from "express";

import {
  updateSettingsSchema,
} from "../validators/settings.validator";

import {
  getUserSettings,
  SettingsServiceError,
  updateUserSettings,
} from "../services/settings.service";

// GET the logged-in user's settings.
export async function getSettingsController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const settings = await getUserSettings(req.user!.id);

    res.status(200).json({
      message: "Settings retrieved successfully",
      settings,
    });
  } catch (error) {
    handleSettingsError(error, res, "Get settings");
  }
}

// UPDATE the logged-in user's settings.
export async function updateSettingsController(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = updateSettingsSchema.safeParse(req.body);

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
    const settings = await updateUserSettings(
      req.user!.id,
      validation.data,
    );

    res.status(200).json({
      message: "Settings updated successfully",
      settings,
    });
  } catch (error) {
    handleSettingsError(error, res, "Update settings");
  }
}

// Handle known service errors and unexpected server errors.
function handleSettingsError(
  error: unknown,
  res: Response,
  operation: string,
): void {
  if (error instanceof SettingsServiceError) {
    res.status(error.statusCode).json({
      message: error.message,
    });
    return;
  }

  console.error(`${operation} error:`, error);

  res.status(500).json({
    message: "Something went wrong. Please try again later.",
  });
}
