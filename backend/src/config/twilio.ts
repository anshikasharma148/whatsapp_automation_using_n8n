import twilio from 'twilio';
import dotenv from 'dotenv';

// Load environment variables if not already loaded
import path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const accountSid = process.env.TWILIO_ACCOUNT_SID || '';
const authToken = process.env.TWILIO_AUTH_TOKEN || '';
const whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER || '';
const phoneNumber = process.env.TWILIO_PHONE_NUMBER || '';

if (!accountSid || !authToken) {
  throw new Error('Twilio credentials are not configured. Please set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN');
}

export const twilioClient = twilio(accountSid, authToken);
export const TWILIO_WHATSAPP_NUMBER = whatsappNumber;
export const TWILIO_PHONE_NUMBER = phoneNumber;

export const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);
export const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || '6', 10);

