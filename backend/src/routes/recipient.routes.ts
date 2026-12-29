
import { Router } from "express";

import {
  createRecipientController,
  deleteRecipientController,
  getRecipientController,
  getRecipientsController,
  updateRecipientController,
} from "../controllers/recipient.controller";

import { authenticateToken } from "../middlewares/auth.middleware";

// Create a router dedicated to recipient APIs.
const recipientRouter = Router();

// All recipient endpoints require a valid JWT.
recipientRouter.use(authenticateToken);

// Add a new recipient.
recipientRouter.post("/", createRecipientController);

// Get all recipients belonging to the logged-in user.
recipientRouter.get("/", getRecipientsController);

// Get one recipient.
recipientRouter.get("/:recipientId", getRecipientController);

// Update a recipient.
recipientRouter.patch("/:recipientId", updateRecipientController);

// Delete a recipient.
recipientRouter.delete("/:recipientId", deleteRecipientController);

export default recipientRouter;
