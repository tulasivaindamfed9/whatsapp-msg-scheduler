
import type { Request, Response } from "express";

import {
  createRecipientSchema,
  recipientIdSchema,
  updateRecipientSchema,
} from "../validators/recipient.validator";

import {
  createRecipient,
  deleteRecipient,
  getRecipientById,
  getRecipients,
  RecipientServiceError,
  updateRecipient,
} from "../services/recipient.service";

// Handles POST /api/recipients.
export async function createRecipientController(
  req: Request,
  res: Response,
): Promise<void> {
  const validation = createRecipientSchema.safeParse(req.body);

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
    const recipient = await createRecipient(
      req.user!.id,
      validation.data,
    );

    res.status(201).json({
      message: "Recipient created successfully",
      recipient,
    });
  } catch (error) {
    handleRecipientError(error, res, "Create recipient");
  }
}

// Handles GET /api/recipients.
export async function getRecipientsController(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const recipients = await getRecipients(req.user!.id);

    res.status(200).json({
      message: "Recipients retrieved successfully",
      recipients,
    });
  } catch (error) {
    handleRecipientError(error, res, "Get recipients");
  }
}

// Handles GET /api/recipients/:recipientId.
export async function getRecipientController(
  req: Request,
  res: Response,
): Promise<void> {
  const idValidation = recipientIdSchema.safeParse(
    req.params.recipientId,
  );

  if (!idValidation.success) {
    res.status(400).json({
      message: "Invalid recipient ID",
    });

    return;
  }

  try {
    const recipient = await getRecipientById(
      req.user!.id,
      idValidation.data,
    );

    res.status(200).json({
      message: "Recipient retrieved successfully",
      recipient,
    });
  } catch (error) {
    handleRecipientError(error, res, "Get recipient");
  }
}

// Handles PATCH /api/recipients/:recipientId.
export async function updateRecipientController(
  req: Request,
  res: Response,
): Promise<void> {
  const idValidation = recipientIdSchema.safeParse(
    req.params.recipientId,
  );

  if (!idValidation.success) {
    res.status(400).json({
      message: "Invalid recipient ID",
    });

    return;
  }

  const validation = updateRecipientSchema.safeParse(req.body);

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
    const recipient = await updateRecipient(
      req.user!.id,
      idValidation.data,
      validation.data,
    );

    res.status(200).json({
      message: "Recipient updated successfully",
      recipient,
    });
  } catch (error) {
    handleRecipientError(error, res, "Update recipient");
  }
}

// Handles DELETE /api/recipients/:recipientId.
export async function deleteRecipientController(
  req: Request,
  res: Response,
): Promise<void> {
  const idValidation = recipientIdSchema.safeParse(
    req.params.recipientId,
  );

  if (!idValidation.success) {
    res.status(400).json({
      message: "Invalid recipient ID",
    });

    return;
  }

  try {
    await deleteRecipient(req.user!.id, idValidation.data);

    res.status(200).json({
      message: "Recipient deleted successfully",
    });
  } catch (error) {
    handleRecipientError(error, res, "Delete recipient");
  }
}

// Handles expected service errors in one reusable place.
function handleRecipientError(
  error: unknown,
  res: Response,
  operation: string,
): void {
  if (error instanceof RecipientServiceError) {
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
