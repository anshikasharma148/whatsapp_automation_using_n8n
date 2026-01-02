import User, { IUser } from '../models/User';
import { generateOTP, sendOTP } from './twilioService';
import { OTP_EXPIRY_MINUTES } from '../config/twilio';
import logger from '../utils/logger';

export interface OTPResult {
  success: boolean;
  message: string;
  otpCode?: string;
}

export interface VerifyOTPResult {
  success: boolean;
  message: string;
  user?: IUser;
}

/**
 * Generate and send OTP to user
 */
export const requestOTP = async (phoneNumber: string): Promise<OTPResult> => {
  try {
    // Normalize phone number
    const normalizedPhone = normalizePhoneNumber(phoneNumber);

    // Generate OTP
    const otpCode = generateOTP();
    const otpExpiry = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    // Find or create user
    let user = await User.findOne({ phoneNumber: normalizedPhone });

    if (!user) {
      user = new User({
        phoneNumber: normalizedPhone,
        isAuthenticated: false,
        conversationState: 'authenticating',
        currentQuestionIndex: 0,
      });
    }

    // Update OTP details
    user.otpCode = otpCode;
    user.otpExpiry = otpExpiry;
    user.isAuthenticated = false;
    user.conversationState = 'authenticating';
    user.lastActivity = new Date();

    await user.save();

    // Send OTP via SMS
    try {
      await sendOTP(normalizedPhone, otpCode);
      logger.info(`OTP sent to ${normalizedPhone}`);
    } catch (smsError: any) {
      logger.error(`Failed to send OTP SMS to ${normalizedPhone}:`, smsError);
      throw smsError; // Re-throw to be caught by outer catch
    }

    return {
      success: true,
      message: 'OTP sent successfully',
      otpCode: process.env.NODE_ENV === 'development' ? otpCode : undefined, // Only return in dev
    };
  } catch (error: any) {
    logger.error('Error requesting OTP:', error);
    return {
      success: false,
      message: error.message || 'Failed to send OTP',
    };
  }
};

/**
 * Verify OTP code
 */
export const verifyOTP = async (phoneNumber: string, otpCode: string): Promise<VerifyOTPResult> => {
  try {
    const normalizedPhone = normalizePhoneNumber(phoneNumber);

    const user = await User.findOne({ phoneNumber: normalizedPhone });

    if (!user) {
      return {
        success: false,
        message: 'User not found. Please request a new OTP.',
      };
    }

    // Check if OTP exists
    if (!user.otpCode) {
      return {
        success: false,
        message: 'No OTP found. Please request a new OTP.',
      };
    }

    // Check if OTP is expired
    if (user.otpExpiry && user.otpExpiry < new Date()) {
      return {
        success: false,
        message: 'OTP has expired. Please request a new OTP.',
      };
    }

    // Verify OTP
    if (user.otpCode !== otpCode.trim()) {
      return {
        success: false,
        message: 'Invalid OTP code. Please try again.',
      };
    }

    // OTP verified successfully
    user.isAuthenticated = true;
    user.otpCode = undefined;
    user.otpExpiry = undefined;
    user.conversationState = 'collecting';
    user.currentQuestionIndex = 0;
    user.lastActivity = new Date();

    await user.save();

    logger.info(`OTP verified for ${normalizedPhone}`);

    return {
      success: true,
      message: 'OTP verified successfully',
      user,
    };
  } catch (error: any) {
    logger.error('Error verifying OTP:', error);
    return {
      success: false,
      message: error.message || 'Failed to verify OTP',
    };
  }
};

/**
 * Normalize phone number to E.164 format
 */
const normalizePhoneNumber = (phoneNumber: string): string => {
  // Remove whatsapp: prefix if present
  let cleaned = phoneNumber.replace(/^whatsapp:/, '');
  
  // Remove all non-digit characters except +
  let normalized = cleaned.replace(/[^\d+]/g, '');

  // If it doesn't start with +, add it
  if (!normalized.startsWith('+')) {
    normalized = '+' + normalized;
  }

  return normalized;
};

