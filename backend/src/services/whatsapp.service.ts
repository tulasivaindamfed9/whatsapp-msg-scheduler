
import { sendWhatsAppTemplateMessage } from "../providers/whatsapp-cloud.provider";

export async function sendTestWhatsAppMessage(
  recipientPhone: string,
  message: string
) {
  return sendWhatsAppTemplateMessage(recipientPhone, message);
}
