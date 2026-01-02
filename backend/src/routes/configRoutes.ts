import { Router } from 'express';
import { loadQuestionsFromConfig } from '../services/questionService';
import logger from '../utils/logger';
import fs from 'fs';
import path from 'path';

const router = Router();

/**
 * POST /api/config/questions
 * Load questions from JSON config
 */
router.post('/questions', async (req, res) => {
  try {
    const config = req.body;

    if (!config || !config.questions || !Array.isArray(config.questions)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid config format. Expected { questions: [...] }',
      });
    }

    const questions = await loadQuestionsFromConfig(config);
    return res.json({ success: true, message: `Loaded ${questions.length} questions`, questions });
  } catch (error: any) {
    logger.error('Error loading questions config:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/config/questions/file
 * Load questions from JSON file
 */
router.post('/questions/file', async (req, res) => {
  try {
    const { filePath } = req.body;

    if (!filePath) {
      return res.status(400).json({ success: false, message: 'File path is required' });
    }

    const fullPath = path.resolve(filePath);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'Config file not found' });
    }

    const fileContent = fs.readFileSync(fullPath, 'utf-8');
    const config = JSON.parse(fileContent);

    if (!config || !config.questions || !Array.isArray(config.questions)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid config format. Expected { questions: [...] }',
      });
    }

    const questions = await loadQuestionsFromConfig(config);
    return res.json({ success: true, message: `Loaded ${questions.length} questions from file`, questions });
  } catch (error: any) {
    logger.error('Error loading questions from file:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

