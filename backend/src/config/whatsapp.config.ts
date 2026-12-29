
interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  businessAccountId: string;
  apiVersion: string;
  templateName: string;
  templateLanguage: string;
  appSecret: string;
  webhookVerifyToken: string;
}

export function whatsappConfig(): WhatsAppConfig {
  const config = {
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
    apiVersion: process.env.WHATSAPP_API_VERSION,
    templateName: process.env.WHATSAPP_TEMPLATE_NAME,
    templateLanguage: process.env.WHATSAPP_TEMPLATE_LANGUAGE,
    appSecret: process.env.META_APP_SECRET || "",

webhookVerifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN || "",
  };

  
  // Fail early if any required configuration is missing.
  for (const [key, value] of Object.entries(config)) {
    if (!value) {
      throw new Error(`Missing environment variable: ${key}`);
    }
  }

  if (!/^v\d+\.\d+$/.test(config.apiVersion!)) {
    throw new Error("Invalid WhatsApp Graph API version.");
  }

  return {
    accessToken: config.accessToken!,
    phoneNumberId: config.phoneNumberId!,
    businessAccountId: config.businessAccountId!,
    apiVersion: config.apiVersion!,
    templateName: config.templateName!,
    templateLanguage: config.templateLanguage!,
    appSecret: config.appSecret!,
    webhookVerifyToken: config.webhookVerifyToken!,
  };
}

