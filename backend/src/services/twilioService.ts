import { twilioClient, TWILIO_WHATSAPP_NUMBER, TWILIO_PHONE_NUMBER, OTP_LENGTH } from '../config/twilio';
import logger from '../utils/logger';

/**
 * Generate a random OTP code
 */
export const generateOTP = (): string => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < OTP_LENGTH; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
};

/**
 * Send OTP via WhatsApp (since SMS phone number may not be available)
 */
export const sendOTP = async (phoneNumber: string, otpCode: string): Promise<void> => {
  try {
    const message = `Your verification code is: ${otpCode}. This code will expire in 10 minutes.`;

    // Send via WhatsApp instead of SMS
    await twilioClient.messages.create({
      body: message,
      from: TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:${phoneNumber}`,
    });

    logger.info(`OTP sent via WhatsApp to ${phoneNumber}`);
  } catch (error: any) {
    logger.error('Error sending OTP via WhatsApp:', error);
    throw new Error(`Failed to send OTP: ${error.message}`);
  }
};

/**
 * Send WhatsApp message
 */
export const sendWhatsAppMessage = async (phoneNumber: string, message: string): Promise<void> => {
  try {
    await twilioClient.messages.create({
      body: message,
      from: TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:${phoneNumber}`,
    });

    logger.info(`WhatsApp message sent to ${phoneNumber}`);
  } catch (error: any) {
    logger.error('Error sending WhatsApp message:', error);
    throw new Error(`Failed to send WhatsApp message: ${error.message}`);
  }
};

/**
 * Send WhatsApp message with media
 */
export const sendWhatsAppMedia = async (
  phoneNumber: string,
  mediaUrl: string,
  caption?: string
): Promise<void> => {
  try {
    await twilioClient.messages.create({
      body: caption || '',
      from: TWILIO_WHATSAPP_NUMBER,
      to: `whatsapp:${phoneNumber}`,
      mediaUrl: [mediaUrl],
    });

    logger.info(`WhatsApp media sent to ${phoneNumber}`);
  } catch (error: any) {
    logger.error('Error sending WhatsApp media:', error);
    throw new Error(`Failed to send WhatsApp media: ${error.message}`);
  }
};

