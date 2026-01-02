import { Request, Response } from 'express';
import { requestOTP, verifyOTP } from '../services/otpService';
import { sendWhatsAppMessage } from '../services/twilioService';
import User from '../models/User';
import { getQuestionByOrder } from '../services/questionService';
import { saveResponse } from '../services/responseService';
import { validateResponse, normalizeAnswer } from '../utils/validators';
import { checkSessionTimeout, updateLastActivity } from '../services/sessionService';
import logger from '../utils/logger';

/**
 * Handle incoming WhatsApp messages from Twilio
 */
export const handleWhatsAppWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    const { From, Body } = req.body;

    // Extract phone number (remove whatsapp: prefix)
    const phoneNumber = From?.replace('whatsapp:', '') || '';
    const messageBody = Body?.trim() || '';

    logger.info(`Received WhatsApp message from ${phoneNumber}: ${messageBody}`);

    // Find or create user
    let user = await User.findOne({ phoneNumber });

    if (!user) {
      // New user - initiate OTP flow
      try {
        const otpResult = await requestOTP(phoneNumber);
        if (otpResult.success) {
          await sendWhatsAppMessage(
            phoneNumber,
            'Welcome! Please enter the OTP code sent to your WhatsApp to continue.'
          );
        } else {
          await sendWhatsAppMessage(phoneNumber, 'Sorry, we encountered an error. Please try again later.');
        }
      } catch (error: any) {
        logger.error('Error in OTP request flow:', error);
        await sendWhatsAppMessage(phoneNumber, 'Sorry, we encountered an error. Please try again later.');
      }
      res.status(200).json({ success: true });
      return;
    }

    // Check session timeout
    const isExpired = await checkSessionTimeout(phoneNumber);
    if (isExpired && user.conversationState !== 'authenticating') {
      await sendWhatsAppMessage(
        phoneNumber,
        'Your session has expired. Please send a new message to start again.'
      );
      res.status(200).json({ success: true });
      return;
    }

    // Update last activity
    await updateLastActivity(phoneNumber);

    // Check if user is authenticated
    if (!user.isAuthenticated) {
      // Check if message looks like an OTP (6 digits)
      const isOTPFormat = /^\d{6}$/.test(messageBody.trim());
      
      // If message is not an OTP format, or OTP is expired/missing, request new OTP
      if (!isOTPFormat || !user.otpCode || (user.otpExpiry && user.otpExpiry < new Date())) {
        try {
          const otpResult = await requestOTP(phoneNumber);
          if (otpResult.success) {
            await sendWhatsAppMessage(
              phoneNumber,
              'Welcome! Please enter the OTP code sent to your WhatsApp to continue.'
            );
          } else {
            await sendWhatsAppMessage(phoneNumber, 'Sorry, we encountered an error. Please try again later.');
          }
        } catch (error: any) {
          logger.error('Error in OTP request flow:', error);
          await sendWhatsAppMessage(phoneNumber, 'Sorry, we encountered an error. Please try again later.');
        }
        res.status(200).json({ success: true });
        return;
      }
      
      // User is in authentication phase - verify OTP
      try {
        const verifyResult = await verifyOTP(phoneNumber, messageBody);
        if (verifyResult.success) {
          await sendWhatsAppMessage(phoneNumber, 'Authentication successful! Let\'s start collecting your feedback.');
          // Get first question
          const firstQuestion = await getQuestionByOrder(0);
          if (firstQuestion) {
            await sendQuestionMessage(phoneNumber, firstQuestion);
          } else {
            await sendWhatsAppMessage(phoneNumber, 'No questions available at this time.');
          }
        } else {
          await sendWhatsAppMessage(phoneNumber, verifyResult.message);
        }
      } catch (error: any) {
        logger.error('Error in OTP verification:', error);
        await sendWhatsAppMessage(phoneNumber, 'Sorry, we encountered an error. Please try again.');
      }
      res.status(200).json({ success: true });
      return;
    }

    // User is authenticated - handle feedback collection
    if (user.conversationState === 'completed') {
      await sendWhatsAppMessage(
        phoneNumber,
        'Thank you! You have already completed the feedback survey. If you want to start again, please contact support.'
      );
      res.status(200).json({ success: true });
      return;
    }

    if (user.conversationState === 'expired') {
      await sendWhatsAppMessage(
        phoneNumber,
        'Your session has expired. Please start a new session by sending a message.'
      );
      res.status(200).json({ success: true });
      return;
    }

    // Get current question
    const currentQuestion = await getQuestionByOrder(user.currentQuestionIndex);
    if (!currentQuestion) {
      await sendWhatsAppMessage(phoneNumber, 'No more questions. Thank you for your feedback!');
      user.conversationState = 'completed';
      await user.save();
      res.status(200).json({ success: true });
      return;
    }

    // Validate and save response
    const normalizedAnswer = normalizeAnswer(currentQuestion.type, messageBody);
    const validation = validateResponse(
      currentQuestion.type,
      normalizedAnswer,
      currentQuestion.validation,
      currentQuestion.options
    );

    if (!validation.isValid) {
      await sendWhatsAppMessage(phoneNumber, `Invalid answer: ${validation.error}. Please try again.`);
      await sendQuestionMessage(phoneNumber, currentQuestion);
      res.status(200).json({ success: true });
      return;
    }

    // Save response
    const saveResult = await saveResponse({
      sessionId: user.sessionId,
      phoneNumber: user.phoneNumber,
      questionId: currentQuestion.questionId,
      answer: normalizedAnswer,
    });

    if (!saveResult.success) {
      await sendWhatsAppMessage(phoneNumber, 'Sorry, we encountered an error saving your response. Please try again.');
      res.status(200).json({ success: true });
      return;
    }

    // Check if survey is complete
    if (saveResult.isComplete) {
      await sendWhatsAppMessage(
        phoneNumber,
        'Thank you for completing the feedback survey! Your responses have been recorded.'
      );
      res.status(200).json({ success: true });
      return;
    }

    // Get next question
    if (saveResult.nextQuestionIndex !== undefined) {
      const nextQuestion = await getQuestionByOrder(saveResult.nextQuestionIndex);
      if (nextQuestion) {
        await sendQuestionMessage(phoneNumber, nextQuestion);
      } else {
        await sendWhatsAppMessage(phoneNumber, 'Thank you for your feedback!');
        user.conversationState = 'completed';
        await user.save();
      }
    }

    res.status(200).json({ success: true });
  } catch (error: any) {
    logger.error('Error handling WhatsApp webhook:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

/**
 * Send question message to user
 */
const sendQuestionMessage = async (phoneNumber: string, question: any): Promise<void> => {
  let message = question.text;

  if (question.options && question.options.length > 0) {
    message += '\n\nOptions:';
    question.options.forEach((option: string, index: number) => {
      message += `\n${index + 1}. ${option}`;
    });
  }

  if (question.type === 'rating') {
    const min = question.validation?.min || 1;
    const max = question.validation?.max || 5;
    message += `\n\nPlease rate from ${min} to ${max}`;
  }

  if (question.type === 'yes-no') {
    message += '\n\nPlease reply with "yes" or "no"';
  }

  if (question.type === 'date-time') {
    message += '\n\nPlease reply with date/time in format: YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss';
  }

  await sendWhatsAppMessage(phoneNumber, message);
};

/**
 * Handle OTP verification webhook (for n8n)
 */
export const handleOTPVerify = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phoneNumber, otpCode } = req.body;

    if (!phoneNumber || !otpCode) {
      res.status(400).json({ success: false, message: 'Phone number and OTP code are required' });
      return;
    }

    const result = await verifyOTP(phoneNumber, otpCode);
    res.status(result.success ? 200 : 400).json(result);
  } catch (error: any) {
    logger.error('Error in OTP verify webhook:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

