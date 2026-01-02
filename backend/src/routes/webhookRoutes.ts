import { Router } from 'express';
import { handleWhatsAppWebhook, handleOTPVerify } from '../controllers/webhookController';

const router = Router();

/**
 * POST /webhook/whatsapp
 * Receive WhatsApp messages from Twilio
 */
router.post('/whatsapp', handleWhatsAppWebhook);

/**
 * POST /webhook/otp-verify
 * Verify OTP code (for n8n)
 */
router.post('/otp-verify', handleOTPVerify);

export default router;

