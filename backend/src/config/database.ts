// We should not create a new Prisma connection every time we need to access the database.

// Instead, we'll create one reusable Prisma Client instance.


// Loads environment variables from the .env file.
import "dotenv/config";

// PostgreSQL driver adapter used by Prisma 7.
import { PrismaPg } from "@prisma/adapter-pg";

// Prisma Client generated from our schema.
import { PrismaClient } from "../../generated/prisma/client";

// Read the database connection URL.
const connectionString = process.env.DATABASE_URL;

// Stop application startup if the database URL is missing.
if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

// Create the PostgreSQL adapter.
const adapter = new PrismaPg({
  connectionString,
});

// Create one reusable Prisma Client instance.
export const prisma = new PrismaClient({
  adapter,
});
