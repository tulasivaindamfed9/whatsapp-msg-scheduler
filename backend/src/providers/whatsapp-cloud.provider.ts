import {
  whatsappConfig,
} from "../config/whatsapp.config";

// Meta returns this ID when it accepts a message.
interface WhatsAppApiResponse {
  messages?: {
    id: string;
  }[];
  error?: {
    message?: string;
    code?: number;
  };
}

// We use this class to identify errors that can be retried.
export class WhatsAppApiError extends Error {
  retryable: boolean;

  constructor(message: string, retryable: boolean) {
    super(message);
    this.name = "WhatsAppApiError";
    this.retryable = retryable;
  }
}

export async function sendWhatsAppTemplateMessage(
  recipientPhone: string,
  message: string
): Promise<string> {
  const phone = recipientPhone.replace(/\D/g, "");

  if (phone.length < 8 || phone.length > 15) {
    throw new WhatsAppApiError(
      "Invalid recipient phone number",
      false
    );
  }

  const url =
    `https://graph.facebook.com/` +
    `${whatsappConfig().apiVersion}/` +
    `${whatsappConfig().phoneNumberId}/messages`;

  try {
    const response = await fetch(url, {
      method: "POST",

      headers: {
        Authorization: `Bearer ${whatsappConfig().accessToken}`,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: phone,
        type: "template",

        template: {
          name: whatsappConfig().templateName,
          language: {
            code: whatsappConfig().templateLanguage,
          },

          components: [
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: message,
                },
              ],
            },
          ],
        },
      }),
    });

    const result =
      (await response.json()) as WhatsAppApiResponse;

    if (!response.ok) {
      const errorMessage =
        result.error?.message || "WhatsApp API request failed";

      // Rate limits and server errors may be temporary.
      const retryable =
        response.status === 429 ||
        response.status >= 500 ||
        result.error?.code === 130429;

      throw new WhatsAppApiError(errorMessage, retryable);
    }

    const messageId = result.messages?.[0]?.id;

    if (!messageId) {
      throw new WhatsAppApiError(
        "Meta did not return a message ID",
        true
      );
    }

    return messageId;
  } catch (error) {
    if (error instanceof WhatsAppApiError) {
      throw error;
    }

    // Network errors may be temporary, so allow retries.
    throw new WhatsAppApiError(
      error instanceof Error
        ? error.message
        : "Unknown WhatsApp API error",
      true
    );
  }
}