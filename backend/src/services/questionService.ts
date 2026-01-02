import Question, { IQuestion, QuestionType } from '../models/Question';
import logger from '../utils/logger';

export interface QuestionConfig {
  questions: Array<{
    questionId?: string;
    type: QuestionType;
    text: string;
    options?: string[];
    validation?: {
      min?: number;
      max?: number;
      minLength?: number;
      maxLength?: number;
      pattern?: string;
    };
    order: number;
    required?: boolean;
    config?: Record<string, any>;
  }>;
}

/**
 * Load questions from JSON config and save to database
 */
export const loadQuestionsFromConfig = async (config: QuestionConfig): Promise<IQuestion[]> => {
  try {
    const questions: IQuestion[] = [];

    for (const qConfig of config.questions) {
      // Check if question already exists
      let question = await Question.findOne({ order: qConfig.order });

      if (question) {
        // Update existing question
        question.type = qConfig.type;
        question.text = qConfig.text;
        question.options = qConfig.options;
        question.validation = qConfig.validation || {};
        question.required = qConfig.required !== undefined ? qConfig.required : true;
        question.config = qConfig.config || {};
        await question.save();
      } else {
        // Create new question
        question = new Question({
          type: qConfig.type,
          text: qConfig.text,
          options: qConfig.options,
          validation: qConfig.validation || {},
          order: qConfig.order,
          required: qConfig.required !== undefined ? qConfig.required : true,
          config: qConfig.config || {},
        });
        await question.save();
      }

      questions.push(question);
    }

    logger.info(`Loaded ${questions.length} questions from config`);
    return questions;
  } catch (error: any) {
    logger.error('Error loading questions from config:', error);
    throw new Error(`Failed to load questions: ${error.message}`);
  }
};

/**
 * Get all questions ordered by order field
 */
export const getAllQuestions = async (): Promise<IQuestion[]> => {
  try {
    return await Question.find().sort({ order: 1 });
  } catch (error: any) {
    logger.error('Error fetching all questions:', error);
    throw new Error(`Failed to fetch questions: ${error.message}`);
  }
};

/**
 * Get question by ID
 */
export const getQuestionById = async (questionId: string): Promise<IQuestion | null> => {
  try {
    return await Question.findOne({ questionId });
  } catch (error: any) {
    logger.error('Error fetching question by ID:', error);
    throw new Error(`Failed to fetch question: ${error.message}`);
  }
};

/**
 * Get question by order
 */
export const getQuestionByOrder = async (order: number): Promise<IQuestion | null> => {
  try {
    return await Question.findOne({ order });
  } catch (error: any) {
    logger.error('Error fetching question by order:', error);
    throw new Error(`Failed to fetch question: ${error.message}`);
  }
};

/**
 * Get next question for user based on current index
 */
export const getNextQuestion = async (currentIndex: number): Promise<IQuestion | null> => {
  try {
    const nextOrder = currentIndex + 1;
    return await getQuestionByOrder(nextOrder);
  } catch (error: any) {
    logger.error('Error fetching next question:', error);
    throw new Error(`Failed to fetch next question: ${error.message}`);
  }
};

/**
 * Get total number of questions
 */
export const getTotalQuestions = async (): Promise<number> => {
  try {
    return await Question.countDocuments();
  } catch (error: any) {
    logger.error('Error counting questions:', error);
    throw new Error(`Failed to count questions: ${error.message}`);
  }
};

