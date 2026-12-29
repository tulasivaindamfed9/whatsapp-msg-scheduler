import type { Request, Response } from "express";

import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { whatsappConfig } from "../config/whatsapp.config";

import {
  updateMessageStatus,
} from "../services/whatsapp-webhook.service";

// Verify that the GET request comes from meta developers app(it comes  with our chosen verify token).
export function verifyWhatsAppWebhook(
  req: Request,
  res: Response
) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  const isValid =
    mode === "subscribe" &&
    token === whatsappConfig().webhookVerifyToken &&
    typeof challenge === "string";

  if (!isValid) {
    return res.sendStatus(403);
  }

  // Meta expects the challenge as plain text.
  return res.status(200).type("text/plain").send(challenge);
}

// Check the signature sent by Meta with each POST request.
function isValidMetaSignature(
  rawBody: Buffer,
  signature: string
): boolean {
  const expectedSignature = createHmac(
    "sha256",
    whatsappConfig().appSecret
  )
    .update(rawBody)
    .digest("hex");

  const receivedSignature = signature.replace(/^sha256=/, "");

  const expectedBuffer = Buffer.from(expectedSignature, "hex");
  const receivedBuffer = Buffer.from(receivedSignature, "hex");

  // timingSafeEqual requires both buffers to have equal lengths.
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

// Receive delivery notifications from Meta.
export async function receiveWhatsAppWebhook(
  req: Request,
  res: Response
) {
  console.log("WhatsApp webhook POST received");
  const signature = req.headers["x-hub-signature-256"];
  const rawBody = req.rawBody;

  if (
    typeof signature !== "string" ||
    !rawBody ||
    !whatsappConfig().appSecret
  ) {
    return res.sendStatus(401);
  }

  if (!isValidMetaSignature(rawBody, signature)) {
    console.error("Invalid Meta webhook signature.");
    return res.sendStatus(401);
  }

  try {
    const payload = req.body;
     console.log(
    "Meta webhook received:",
    JSON.stringify(payload, null, 2)
  );

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field !== "messages") {
          continue;
        }

        // Process delivery status notifications.
        for (const status of change.value?.statuses ?? []) {
           // Display each outgoing message status.
        console.log("Received message status:", status);
          await updateMessageStatus(status);
        }
      }
    }

    // Confirm successful processing to Meta.
    return res.sendStatus(200);
  } catch (error) {
    console.error("Webhook processing failed:", error);

    // A server error allows Meta to retry the notification.
    return res.sendStatus(500);
  }
}