
import { prisma } from "../config/database";

import type {
  CreateRecipientInput,
  UpdateRecipientInput,
} from "../validators/recipient.validator";

// Custom error for expected recipient-related failures.
export class RecipientServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);

    this.name = "RecipientServiceError";
    this.statusCode = statusCode;
  }
}

// Checks whether Prisma returned a unique constraint error.
function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

// Adds a recipient for the authenticated user.
export async function createRecipient(
  userId: string,
  input: CreateRecipientInput,
) {
  try {
    return await prisma.recipient.create({
      data: {
        // userId always comes from the verified JWT.
        userId,
        name: input.name,
        countryCode: input.countryCode,
        phone: input.phone,
      },
      select: {
        id: true,
        name: true,
        countryCode: true,
        phone: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  } catch (error) {
    // The database unique constraint prevents duplicate numbers.
    if (isUniqueConstraintError(error)) {
      throw new RecipientServiceError(
        "This phone number already exists in your recipients",
        409,
      );
    }

    throw error;
  }
}

// Returns all recipients belonging to the authenticated user.
export async function getRecipients(userId: string) {
  return prisma.recipient.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      countryCode: true,
      phone: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

// Returns one recipient, but only if it belongs to this user.
export async function getRecipientById(
  userId: string,
  recipientId: string,
) {
  const recipient = await prisma.recipient.findFirst({
    where: {
      id: recipientId,
      userId,
    },
    select: {
      id: true,
      name: true,
      countryCode: true,
      phone: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!recipient) {
    throw new RecipientServiceError("Recipient not found", 404);
  }

  return recipient;
}

// Updates a recipient belonging to the authenticated user.
export async function updateRecipient(
  userId: string,
  recipientId: string,
  input: UpdateRecipientInput,
) {
  // First find the recipient using both its ID and owner ID.
  const existingRecipient = await prisma.recipient.findFirst({
    where: {
      id: recipientId,
      userId,
    },
    select: {
      id: true,
      countryCode: true,
      phone: true,
    },
  });

  if (!existingRecipient) {
    throw new RecipientServiceError("Recipient not found", 404);
  }

  // Check the complete international number after combining
  // the existing values with any updated values.
  const countryCode = input.countryCode ?? existingRecipient.countryCode;
  const phone = input.phone ?? existingRecipient.phone;

  if (countryCode.slice(1).length + phone.length > 15) {
    throw new RecipientServiceError(
      "International phone number cannot exceed 15 digits",
      400,
    );
  }

  try {
    // updateMany lets us include the owner ID in the update condition.
    const result = await prisma.recipient.updateMany({
      where: {
        id: recipientId,
        userId,
      },
      data: input,
    });

    if (result.count === 0) {
      throw new RecipientServiceError("Recipient not found", 404);
    }

    // Return the updated recipient.
    return await getRecipientById(userId, recipientId);
  } catch (error) {
    if (error instanceof RecipientServiceError) {
      throw error;
    }

    if (isUniqueConstraintError(error)) {
      throw new RecipientServiceError(
        "This phone number already exists in your recipients",
        409,
      );
    }

    throw error;
  }
}

// Deletes a recipient only if it belongs to the authenticated user.
export async function deleteRecipient(
  userId: string,
  recipientId: string,
) {
  const result = await prisma.recipient.deleteMany({
    where: {
      id: recipientId,
      userId,
    },
  });

  if (result.count === 0) {
    throw new RecipientServiceError("Recipient not found", 404);
  }
}
