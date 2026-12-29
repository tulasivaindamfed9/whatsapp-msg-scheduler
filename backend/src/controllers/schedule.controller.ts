
import type { Request, Response } from "express";

import {
  createScheduleSchema,
  scheduleIdSchema,
  updateScheduleSchema,
} from "../validators/schedule.validator";

import {
  createSchedule,
  deleteSchedule,
  getScheduleById,
  getSchedules,
  ScheduleServiceError,
  updateSchedule,
} from "../services/schedule.service";

// CREATE schedule
export async function createScheduleController(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = createScheduleSchema.safeParse(req.body);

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
    const schedule = await createSchedule(
      req.user!.id,
      validation.data,
    );

    res.status(201).json({
      message: "Schedule created successfully",
      schedule,
    });
  } catch (error) {
    handleScheduleError(error, res, "Create schedule");
  }
}

// GET all schedules
export async function getSchedulesController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const schedules = await getSchedules(req.user!.id);

    res.status(200).json({
      message: "Schedules retrieved successfully",
      schedules,
    });
  } catch (error) {
    handleScheduleError(error, res, "Get schedules");
  }
}

// GET one schedule
export async function getScheduleController(
  req: Request,
  res: Response,
): Promise<void> {
  const idValidation = scheduleIdSchema.safeParse(
    req.params.scheduleId,
  );

  if (!idValidation.success) {
    res.status(400).json({
      message: "Invalid schedule ID",
    });
    return;
  }

  try {
    const schedule = await getScheduleById(
      req.user!.id,
      idValidation.data,
    );

    res.status(200).json({
      message: "Schedule retrieved successfully",
      schedule,
    });
  } catch (error) {
    handleScheduleError(error, res, "Get schedule");
  }
}

// UPDATE schedule
export async function updateScheduleController(
  req: Request,
  res: Response,
): Promise<void> {
  const idValidation = scheduleIdSchema.safeParse(
    req.params.scheduleId,
  );

  if (!idValidation.success) {
    res.status(400).json({
      message: "Invalid schedule ID",
    });
    return;
  }

  const validation = updateScheduleSchema.safeParse(req.body);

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
    const schedule = await updateSchedule(
      req.user!.id,
      idValidation.data,
      validation.data,
    );

    res.status(200).json({
      message: "Schedule updated successfully",
      schedule,
    });
  } catch (error) {
    handleScheduleError(error, res, "Update schedule");
  }
}

// DELETE schedule
export async function deleteScheduleController(
  req: Request,
  res: Response,
): Promise<void> {
  const idValidation = scheduleIdSchema.safeParse(
    req.params.scheduleId,
  );

  if (!idValidation.success) {
    res.status(400).json({
      message: "Invalid schedule ID",
    });
    return;
  }

  try {
    await deleteSchedule(req.user!.id, idValidation.data);

    res.status(200).json({
      message: "Schedule deleted successfully",
    });
  } catch (error) {
    handleScheduleError(error, res, "Delete schedule");
  }
}

// Handle known service errors and unexpected server errors.
function handleScheduleError(
  error: unknown,
  res: Response,
  operation: string,
): void {
  if (error instanceof ScheduleServiceError) {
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
