// starts the app

import "dotenv/config";

import app from "./app";
import { prisma } from "./config/database";
import { startScheduleWorker } from "./workers/schedule.worker";
import { startDueScheduleWorker } from "./workers/due-schedule.worker";
import { startDeliveryWorker, stopDeliveryWorker } from "./workers/delivery.worker";

// Use the PORT from .env, or default to 5000.
const PORT = Number(process.env.PORT) || 5000;

// Starts the application after establishing the database connection.
async function startServer() {
  try {
    // Verify the database connection before accepting requests.
    await prisma.$connect();

    console.log("Connected to PostgreSQL successfully.");

      // Start the background scheduling worker.
    const stopScheduleWorker = startScheduleWorker();
    const stopDueScheduleWorker = startDueScheduleWorker();
    // Start WhatsApp delivery only when explicitly enabled.

let stopDeliveryWorker: (() => void) | undefined;

if (process.env.WHATSAPP_DELIVERY_ENABLED === "true") {
  stopDeliveryWorker = startDeliveryWorker();
}


     
    // Start the Express HTTP server.
    const server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });

    // Gracefully close the server and database connection.
    const shutdown = (signal: string) => {
      console.log(`${signal} received. Shutting down...`);

           // Stop the background worker first.
      stopScheduleWorker();
      stopDueScheduleWorker();
      stopDeliveryWorker?.();

      server.close(async (error) => {
        try {
          // Close the Prisma database connection.
          await prisma.$disconnect();

          console.log("Database connection closed.");

          if (error) {
            console.error("Error while closing server:", error);
            process.exitCode = 1;
          }
        } catch (disconnectError) {
          console.error(
            "Error while disconnecting from database:",
            disconnectError,
          );

          process.exitCode = 1;
        }
      });
    };

    // Handle normal terminal shutdown and termination signals.
    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start the server:", error);

    // Clean up the database connection if startup fails.
    await prisma.$disconnect();

    process.exitCode = 1;
  }
}

// Execute the startup function.
void startServer();
