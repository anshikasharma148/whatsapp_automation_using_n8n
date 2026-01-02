import { Router } from 'express';
import { getQuestionByOrder, getAllQuestions } from '../services/questionService';
import { saveResponse, getSessionResponses } from '../services/responseService';
import { getFileById, getSessionFiles, getFilePath, fileExists } from '../services/fileService';
import User from '../models/User';
import { validateResponse, normalizeAnswer } from '../utils/validators';
import logger from '../utils/logger';
import path from 'path';

const router = Router();

/**
 * GET /api/questions/:sessionId
 * Get next question for user session
 */
router.get('/questions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const user = await User.findOne({ sessionId });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (!user.isAuthenticated) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    const question = await getQuestionByOrder(user.currentQuestionIndex);
    if (!question) {
      return res.status(404).json({ success: false, message: 'No more questions' });
    }

    return res.json({
      success: true,
      question: {
        questionId: question.questionId,
        type: question.type,
        text: question.text,
        options: question.options,
        validation: question.validation,
        order: question.order,
        required: question.required,
        config: question.config,
      },
      currentIndex: user.currentQuestionIndex,
    });
  } catch (error: any) {
    logger.error('Error fetching question:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/responses
 * Store user response
 */
router.post('/responses', async (req, res) => {
  try {
    const { sessionId, questionId, answer } = req.body;

    if (!sessionId || !questionId || answer === undefined) {
      return res.status(400).json({ success: false, message: 'Session ID, question ID, and answer are required' });
    }

    const user = await User.findOne({ sessionId });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (!user.isAuthenticated) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    // Get question
    const question = await getQuestionByOrder(user.currentQuestionIndex);
    if (!question || question.questionId !== questionId) {
      return res.status(400).json({ success: false, message: 'Invalid question for current session state' });
    }

    // Normalize and validate answer
    const normalizedAnswer = normalizeAnswer(question.type, answer);
    const validation = validateResponse(question.type, normalizedAnswer, question.validation, question.options);

    if (!validation.isValid) {
      return res.status(400).json({ success: false, message: validation.error });
    }

    // Save response
    const result = await saveResponse({
      sessionId,
      phoneNumber: user.phoneNumber,
      questionId,
      answer: normalizedAnswer,
    });

    if (!result.success) {
      return res.status(500).json({ success: false, message: result.message });
    }

    return res.json({
      success: true,
      response: result.response,
      isComplete: result.isComplete,
      nextQuestionIndex: result.nextQuestionIndex,
    });
  } catch (error: any) {
    logger.error('Error saving response:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/sessions/:phone
 * Get user session state
 */
router.get('/sessions/:phone', async (req, res) => {
  try {
    const { phone } = req.params;

    const user = await User.findOne({ phoneNumber: phone });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({
      success: true,
      session: {
        sessionId: user.sessionId,
        phoneNumber: user.phoneNumber,
        isAuthenticated: user.isAuthenticated,
        conversationState: user.conversationState,
        currentQuestionIndex: user.currentQuestionIndex,
        lastActivity: user.lastActivity,
      },
    });
  } catch (error: any) {
    logger.error('Error fetching session:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/files/:fileId
 * Download file
 */
router.get('/files/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;

    const file = await getFileById(fileId);
    if (!file) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const fileExtension = path.extname(file.fileName);
    const filePath = getFilePath(fileId, fileExtension);

    if (!fileExists(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on disk' });
    }

    res.download(filePath, file.fileName);
  } catch (error: any) {
    logger.error('Error downloading file:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/responses/:sessionId
 * Get all responses for a session
 */
router.get('/responses/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const responses = await getSessionResponses(sessionId);
    return res.json({ success: true, responses });
  } catch (error: any) {
    logger.error('Error fetching responses:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/files/session/:sessionId
 * Get all files for a session
 */
router.get('/files/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const files = await getSessionFiles(sessionId);
    return res.json({ success: true, files });
  } catch (error: any) {
    logger.error('Error fetching files:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/questions
 * Get all questions (for admin/config)
 */
router.get('/questions', async (_req, res) => {
  try {
    const questions = await getAllQuestions();
    res.json({ success: true, questions });
  } catch (error: any) {
    logger.error('Error fetching all questions:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

