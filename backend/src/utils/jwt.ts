
import jwt from 'jsonwebtoken';
const { sign } = jwt;
// / These values identify tokens issued by our application.
const JWT_ISSUER = "whatsapp-scheduler-api";
const JWT_AUDIENCE = "whatsapp-scheduler-app";

// Creates a signed JWT containing the user's ID.
export function generateAccessToken(userId: string): string {
  const secret = process.env.JWT_SECRET;

  // Stop token generation if the secret is missing.
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return sign(
    {},
    secret,
    {
      // Stores the user's ID in the standard JWT subject claim.
      subject: userId,

      // Token expires after 7 days.
      expiresIn: "7d",

      // Identifies which application issued this token.
      issuer: JWT_ISSUER,

      // Identifies the application for which the token is intended.
      audience: JWT_AUDIENCE,

      // Explicitly use the HMAC SHA-256 signing algorithm.
      algorithm: "HS256",
    },
  );
}

export { JWT_ISSUER, JWT_AUDIENCE };
