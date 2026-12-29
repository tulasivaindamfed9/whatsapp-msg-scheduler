
import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { z } from "zod";

import {
  JWT_AUDIENCE,
  JWT_ISSUER,
} from "../utils/jwt";

// Validates that the token subject is a valid user UUID.
const userIdSchema = z.string().uuid();

// Checks whether the incoming request has a valid JWT.
export const authenticateToken: RequestHandler = (
  req,
  res,
  next,
) => {
  const secret = process.env.JWT_SECRET;

  // Authentication cannot work without the JWT secret.
  if (!secret) {
    console.error("JWT_SECRET is not configured");

    res.status(500).json({
      message: "Authentication service is not configured",
    });

    return;
  }

  // Read the Authorization header.
  const authorization = req.headers.authorization;

  // Expected format: Bearer <token>
  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      message: "Authentication token is required",
    });

    return;
  }

  // Extract the actual token after the Bearer prefix.
  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    res.status(401).json({
      message: "Authentication token is required",
    });

    return;
  }

  try {
    // Verify the signature, expiration, issuer and audience.
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    // Our token must contain a JWT payload with a valid user ID.
    if (typeof decoded === "string") {
      res.status(401).json({
        message: "Invalid authentication token",
      });

      return;
    }

    const payload = decoded as JwtPayload;

    const userIdResult = userIdSchema.safeParse(payload.sub);

    if (!userIdResult.success) {
      res.status(401).json({
        message: "Invalid authentication token",
      });

      return;
    }

    // Attach the verified user ID to the request.
    req.user = {
      id: userIdResult.data,
    };

    // Continue to the next middleware or controller.
    next();
  } catch {
    // Covers expired, malformed and invalid tokens.
    res.status(401).json({
      message: "Invalid or expired authentication token",
    });
  }
};
