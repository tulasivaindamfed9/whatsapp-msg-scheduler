
import type { Request, Response } from "express";

import {
  historyIdSchema,
  historyQuerySchema,
} from "../validators/history.validator";

import {
  getMessageHistory,
  getMessageHistoryById,
  HistoryServiceError,
} from "../services/history.service";

// GET /api/history
export async function getHistoryController(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = historyQuerySchema.safeParse(req.query);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid history query",
      errors: validation.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  try {
    const result = await getMessageHistory(
      req.user!.id,
      validation.data,
    );

    res.status(200).json({
      message: "Message history retrieved successfully",
      ...result,
    });
  } catch (error) {
    handleHistoryError(error, res, "Get history");
  }
}

// GET /api/history/:historyId
export async function getHistoryByIdController(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = historyIdSchema.safeParse(
    req.params.historyId,
  );

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid history ID",
    });
    return;
  }

  try {
    const history = await getMessageHistoryById(
      req.user!.id,
      validation.data,
    );

    res.status(200).json({
      message: "History record retrieved successfully",
      history,
    });
  } catch (error) {
    handleHistoryError(error, res, "Get history record");
  }
}

// Handle expected service errors and unexpected errors.
function handleHistoryError(
  error: unknown,
  res: Response,
  operation: string,
): void {
  if (error instanceof HistoryServiceError) {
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
