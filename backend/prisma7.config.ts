
// Load environment variables from the .env file.
import "dotenv/config";

// Import Prisma configuration helpers.
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  // Location of our database schema.
  schema: "prisma/",

  // Location where Prisma stores migration files.
  migrations: {
    path: "prisma/migrations",
  },

  // Read the PostgreSQL connection URL from .env.
  datasource: {
    url: env("DATABASE_URL"),
  },
});
