// prepares the app

import express from "express";
import cors from "cors";
import authRouter from "./routes/auth.routes";
import recipientRouter from "./routes/recipient.routes";
import scheduleRouter from "./routes/schedule.routes";
import settingsRouter from "./routes/settings.routes";
import historyRouter from "./routes/history.routes";
import whatsappRouter from "./routes/whatsapp.routes";
import whatsappWebhookRouter from "./routes/whatsapp-webhook.routes";

// Create the Express application.
const app = express();

// Allow requests from our React + Vite frontend during development.
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      process.env.FRONTEND_URL,
    ].filter((url): url is string => Boolean(url)),
  }),
);

// Allows Express to read JSON data sent in request bodies.
// app.use(express.json());

app.use(
  express.json({
    // Save the original body before Express parses the JSON.
    verify: (req, _res, buffer) => {
      (req as typeof req & { rawBody?: Buffer }).rawBody =
        Buffer.from(buffer);
    },
  })
);

// Simple endpoint to check whether our API is running.
app.get("/", (_req, res) => {
  res.status(200).json({
    message: "WhatsApp Scheduler API is running",
  });
});

// Connect authentication routes.
// All authentication APIs start with /api/auth.
app.use("/api/auth", authRouter);

// Recipient APIs.
app.use("/api/recipients", recipientRouter);

// Schedule APIs
app.use("/api/schedules", scheduleRouter);

app.use("/api/settings", settingsRouter);

// Connect history routes.
app.use("/api/history", historyRouter);

// Connect WhatsApp routes.
app.use("/api/whatsapp", whatsappRouter);

app.use("/api/whatsapp/webhook", whatsappWebhookRouter);

// Export the configured application.
// server.ts will start the actual HTTP server.
export default app;
