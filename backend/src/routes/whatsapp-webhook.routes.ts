import { Router } from "express";

import {
  verifyWhatsAppWebhook,
  receiveWhatsAppWebhook,
} from "../controllers/whatsapp-webhook.controller";

const router = Router();

// Meta calls GET when we register our webhook URL.
router.get("/", verifyWhatsAppWebhook);

// Meta sends POST whenever a subscribed event occurs.
router.post("/", receiveWhatsAppWebhook);

export default router;