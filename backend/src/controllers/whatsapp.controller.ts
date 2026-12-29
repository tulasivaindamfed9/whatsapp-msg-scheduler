
import { Request, Response } from "express";

import { testWhatsAppSchema } from "../validators/whatsapp.validator";
import { sendTestWhatsAppMessage } from "../services/whatsapp.service";

export async function sendTestMessage(
  req: Request,
  res: Response
) {
  const validation = testWhatsAppSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      message: "Invalid recipient phone number.",
      errors: validation.error.flatten(),
    });
  }

  try {
    const result = await sendTestWhatsAppMessage(
      validation.data.recipientPhone,
      validation.data.message
    );
   
    return res.status(200).json({
      message: "WhatsApp message accepted by Meta.",
      messageId: result,
    });
  } catch (error) {
    console.error("WhatsApp test delivery failed.");

    return res.status(502).json({
      message:
        error instanceof Error
          ? error.message
          : "WhatsApp message could not be sent.",
    });
  }
}
