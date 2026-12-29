
import { Router } from "express";

import { authenticateToken } from "../middlewares/auth.middleware";
import { sendTestMessage } from "../controllers/whatsapp.controller";

const router = Router();

// Only logged-in users can use this test endpoint.
router.post(
  "/test-message",
  authenticateToken,
  sendTestMessage
);

export default router;
