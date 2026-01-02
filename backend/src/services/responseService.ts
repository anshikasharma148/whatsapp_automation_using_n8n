import Response, { IResponse } from '../models/Response';
import User from '../models/User';
import { getTotalQuestions } from './questionService';
import logger from '../utils/logger';

export interface SaveResponseData {
  sessionId: string;
  phoneNumber: string;
  questionId: string;
  answer: any;
  metadata?: Record<string, any>;
}

export interface SaveResponseResult {
  success: boolean;
  message: string;
  response?: IResponse;
  isComplete?: boolean;
  nextQuestionIndex?: number;
}

/**
 * Save user response
 */
export const saveResponse = async (data: SaveResponseData): Promise<SaveResponseResult> => {
  try {
    // Check if response already exists for this question in this session
    const existingResponse = await Response.findOne({
      sessionId: data.sessionId,
      questionId: data.questionId,
    });

    let response: IResponse;

    if (existingResponse) {
      // Update existing response
      existingResponse.answer = data.answer;
      existingResponse.metadata = { ...existingResponse.metadata, ...(data.metadata || {}) };
      existingResponse.timestamp = new Date();
      await existingResponse.save();
      response = existingResponse;
    } else {
      // Create new response
      response = new Response({
        sessionId: data.sessionId,
        phoneNumber: data.phoneNumber,
        questionId: data.questionId,
        answer: data.answer,
        metadata: data.metadata || {},
      });
      await response.save();
    }

    // Update user's current question index
    const user = await User.findOne({ sessionId: data.sessionId });
    if (user) {
      const totalQuestions = await getTotalQuestions();
      const currentIndex = user.currentQuestionIndex;
      const nextIndex = currentIndex + 1;

      // Check if all questions are answered
      const isComplete = nextIndex >= totalQuestions;

      if (isComplete) {
        user.conversationState = 'completed';
      } else {
        user.currentQuestionIndex = nextIndex;
      }
      user.lastActivity = new Date();
      await user.save();

      logger.info(`Response saved for session ${data.sessionId}, question ${data.questionId}`);

      return {
        success: true,
        message: 'Response saved successfully',
        response,
        isComplete,
        nextQuestionIndex: isComplete ? undefined : nextIndex,
      };
    }

    return {
      success: true,
      message: 'Response saved successfully',
      response,
      isComplete: false,
    };
  } catch (error: any) {
    logger.error('Error saving response:', error);
    return {
      success: false,
      message: error.message || 'Failed to save response',
    };
  }
};

/**
 * Get all responses for a session
 */
export const getSessionResponses = async (sessionId: string): Promise<IResponse[]> => {
  try {
    return await Response.find({ sessionId }).sort({ timestamp: 1 });
  } catch (error: any) {
    logger.error('Error fetching session responses:', error);
    throw new Error(`Failed to fetch responses: ${error.message}`);
  }
};

/**
 * Get response by question ID and session ID
 */
export const getResponseByQuestion = async (
  sessionId: string,
  questionId: string
): Promise<IResponse | null> => {
  try {
    return await Response.findOne({ sessionId, questionId });
  } catch (error: any) {
    logger.error('Error fetching response by question:', error);
    throw new Error(`Failed to fetch response: ${error.message}`);
  }
};

/**
 * Get all responses for a phone number
 */
export const getUserResponses = async (phoneNumber: string): Promise<IResponse[]> => {
  try {
    return await Response.find({ phoneNumber }).sort({ timestamp: -1 });
  } catch (error: any) {
    logger.error('Error fetching user responses:', error);
    throw new Error(`Failed to fetch user responses: ${error.message}`);
  }
};

