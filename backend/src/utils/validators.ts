import { QuestionType, ValidationRules } from '../models/Question';
import logger from './logger';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate response based on question type and validation rules
 */
export const validateResponse = (
  questionType: QuestionType,
  answer: any,
  validation?: ValidationRules,
  options?: string[]
): ValidationResult => {
  try {
    // Check if answer is provided for required questions
    if (validation?.required !== false && (answer === null || answer === undefined || answer === '')) {
      return {
        isValid: false,
        error: 'This question is required. Please provide an answer.',
      };
    }

    // If not required and empty, it's valid
    if (validation?.required === false && (answer === null || answer === undefined || answer === '')) {
      return { isValid: true };
    }

    switch (questionType) {
      case 'multi-select-radio':
        return validateMultiSelectRadio(answer, options);

      case 'checkbox':
        return validateCheckbox(answer, options);

      case 'single-word':
        return validateSingleWord(answer, validation);

      case 'multi-line':
        return validateMultiLine(answer, validation);

      case 'rating':
        return validateRating(answer, validation);

      case 'yes-no':
        return validateYesNo(answer);

      case 'date-time':
        return validateDateTime(answer);

      case 'numeric':
        return validateNumeric(answer, validation);

      default:
        return {
          isValid: false,
          error: 'Unknown question type',
        };
    }
  } catch (error: any) {
    logger.error('Validation error:', error);
    return {
      isValid: false,
      error: error.message || 'Validation failed',
    };
  }
};

/**
 * Validate multi-select radio (single choice)
 */
const validateMultiSelectRadio = (answer: any, options?: string[]): ValidationResult => {
  if (typeof answer !== 'string') {
    return {
      isValid: false,
      error: 'Answer must be a single text value',
    };
  }

  if (options && options.length > 0 && !options.includes(answer)) {
    return {
      isValid: false,
      error: `Answer must be one of: ${options.join(', ')}`,
    };
  }

  return { isValid: true };
};

/**
 * Validate checkbox (multiple selections)
 */
const validateCheckbox = (answer: any, options?: string[]): ValidationResult => {
  if (!Array.isArray(answer)) {
    return {
      isValid: false,
      error: 'Answer must be an array of selected options',
    };
  }

  if (answer.length === 0) {
    return {
      isValid: false,
      error: 'Please select at least one option',
    };
  }

  if (options && options.length > 0) {
    const invalidOptions = answer.filter((opt) => !options.includes(opt));
    if (invalidOptions.length > 0) {
      return {
        isValid: false,
        error: `Invalid options: ${invalidOptions.join(', ')}. Valid options are: ${options.join(', ')}`,
      };
    }
  }

  return { isValid: true };
};

/**
 * Validate single-word text input
 */
const validateSingleWord = (answer: any, validation?: ValidationRules): ValidationResult => {
  if (typeof answer !== 'string') {
    return {
      isValid: false,
      error: 'Answer must be a text value',
    };
  }

  // Check if it's actually a single word (no spaces)
  if (answer.trim().includes(' ')) {
    return {
      isValid: false,
      error: 'Answer must be a single word (no spaces)',
    };
  }

  const length = answer.trim().length;

  if (validation?.minLength && length < validation.minLength) {
    return {
      isValid: false,
      error: `Answer must be at least ${validation.minLength} characters long`,
    };
  }

  if (validation?.maxLength && length > validation.maxLength) {
    return {
      isValid: false,
      error: `Answer must be no more than ${validation.maxLength} characters long`,
    };
  }

  if (validation?.pattern) {
    const regex = new RegExp(validation.pattern);
    if (!regex.test(answer)) {
      return {
        isValid: false,
        error: 'Answer does not match the required format',
      };
    }
  }

  return { isValid: true };
};

/**
 * Validate multi-line text input
 */
const validateMultiLine = (answer: any, validation?: ValidationRules): ValidationResult => {
  if (typeof answer !== 'string') {
    return {
      isValid: false,
      error: 'Answer must be a text value',
    };
  }

  const length = answer.trim().length;

  if (validation?.minLength && length < validation.minLength) {
    return {
      isValid: false,
      error: `Answer must be at least ${validation.minLength} characters long`,
    };
  }

  if (validation?.maxLength && length > validation.maxLength) {
    return {
      isValid: false,
      error: `Answer must be no more than ${validation.maxLength} characters long`,
    };
  }

  if (validation?.pattern) {
    const regex = new RegExp(validation.pattern);
    if (!regex.test(answer)) {
      return {
        isValid: false,
        error: 'Answer does not match the required format',
      };
    }
  }

  return { isValid: true };
};

/**
 * Validate rating (numeric)
 */
const validateRating = (answer: any, validation?: ValidationRules): ValidationResult => {
  const num = typeof answer === 'string' ? parseFloat(answer) : answer;

  if (isNaN(num) || typeof num !== 'number') {
    return {
      isValid: false,
      error: 'Answer must be a number',
    };
  }

  const min = validation?.min ?? 1;
  const max = validation?.max ?? 5;

  if (num < min || num > max) {
    return {
      isValid: false,
      error: `Rating must be between ${min} and ${max}`,
    };
  }

  // Check if it's a whole number (for ratings like 1-5)
  if (!Number.isInteger(num)) {
    return {
      isValid: false,
      error: 'Rating must be a whole number',
    };
  }

  return { isValid: true };
};

/**
 * Validate yes/no (boolean)
 */
const validateYesNo = (answer: any): ValidationResult => {
  const normalized = typeof answer === 'string' ? answer.toLowerCase().trim() : answer;

  if (normalized === true || normalized === 'yes' || normalized === 'y' || normalized === '1') {
    return { isValid: true };
  }

  if (normalized === false || normalized === 'no' || normalized === 'n' || normalized === '0') {
    return { isValid: true };
  }

  return {
    isValid: false,
    error: 'Answer must be "yes" or "no"',
  };
};

/**
 * Validate date/time
 */
const validateDateTime = (answer: any): ValidationResult => {
  if (typeof answer !== 'string') {
    return {
      isValid: false,
      error: 'Answer must be a date/time string',
    };
  }

  const date = new Date(answer);
  if (isNaN(date.getTime())) {
    return {
      isValid: false,
      error: 'Invalid date/time format. Please use ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)',
    };
  }

  return { isValid: true };
};

/**
 * Validate numeric input
 */
const validateNumeric = (answer: any, validation?: ValidationRules): ValidationResult => {
  const num = typeof answer === 'string' ? parseFloat(answer) : answer;

  if (isNaN(num) || typeof num !== 'number') {
    return {
      isValid: false,
      error: 'Answer must be a number',
    };
  }

  if (validation?.min !== undefined && num < validation.min) {
    return {
      isValid: false,
      error: `Number must be at least ${validation.min}`,
    };
  }

  if (validation?.max !== undefined && num > validation.max) {
    return {
      isValid: false,
      error: `Number must be no more than ${validation.max}`,
    };
  }

  return { isValid: true };
};

/**
 * Normalize answer based on question type
 */
export const normalizeAnswer = (questionType: QuestionType, answer: any): any => {
  switch (questionType) {
    case 'yes-no':
      const normalized = typeof answer === 'string' ? answer.toLowerCase().trim() : answer;
      if (normalized === 'yes' || normalized === 'y' || normalized === '1' || normalized === true) {
        return true;
      }
      if (normalized === 'no' || normalized === 'n' || normalized === '0' || normalized === false) {
        return false;
      }
      return answer;

    case 'rating':
    case 'numeric':
      return typeof answer === 'string' ? parseFloat(answer) : answer;

    case 'date-time':
      return typeof answer === 'string' ? new Date(answer).toISOString() : answer;

    case 'checkbox':
      if (typeof answer === 'string') {
        // Try to parse as JSON array, or split by comma
        try {
          return JSON.parse(answer);
        } catch {
          return answer.split(',').map((s) => s.trim());
        }
      }
      return answer;

    default:
      return typeof answer === 'string' ? answer.trim() : answer;
  }
};

