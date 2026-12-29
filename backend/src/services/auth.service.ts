
import { hash ,compare} from "bcryptjs";

import { prisma } from "../config/database";
import type { RegisterInput,LoginInput } from "../validators/auth.validator";
import { generateAccessToken } from "../utils/jwt";

// Custom error for expected registration failures.
export class AuthServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);

    this.name = "AuthServiceError";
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

// Registers a new user in PostgreSQL.
export async function registerUser(input: RegisterInput) {
  // Check whether another account already uses this email.
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    throw new AuthServiceError(
      "An account with this email already exists",
      409,
    );
  }

  // Convert the original password into a secure hash.
  const passwordHash = await hash(input.password, 12);

  try {
    // Save the new user using Prisma.
    // Only return fields that are safe to expose.
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    return user;
  } catch (error) {
    // Handles the rare case where two registration requests
    // try to create the same email at almost the same time.
    if (isUniqueConstraintError(error)) {
      throw new AuthServiceError(
        "An account with this email already exists",
        409,
      );
    }

    // Unexpected database errors should reach the controller.
    throw error;
  }
}

// Logs in an existing user.
export async function loginUser(input: LoginInput) {
  // Find the account using its unique email address.
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
    },
  });

  // Return the same error for an unknown email or wrong password.
  if (!user) {
    throw new AuthServiceError("Invalid email or password", 401);
  }

  // Compare the entered password with the stored bcrypt hash.
  const passwordMatches = await compare(
    input.password,
    user.passwordHash,
  );

  if (!passwordMatches) {
    throw new AuthServiceError("Invalid email or password", 401);
  }

  // Generate a token only after successful password verification.
  const token = generateAccessToken(user.id);

  // Never return the password hash to the frontend.
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
    token,
  };
}



// Returns safe information about the currently authenticated user.
export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
    },
  });

  // The account might have been deleted after the token was issued.
  if (!user) {
    throw new AuthServiceError(
      "User account no longer exists",
      401,
    );
  }

  return user;
}
