import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export type QuestionType =
  | 'multi-select-radio'
  | 'checkbox'
  | 'single-word'
  | 'multi-line'
  | 'rating'
  | 'yes-no'
  | 'date-time'
  | 'numeric';

export interface ValidationRules {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  required?: boolean;
}

export interface IQuestion extends Document {
  questionId: string;
  type: QuestionType;
  text: string;
  options?: string[];
  validation?: ValidationRules;
  order: number;
  required: boolean;
  config: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionSchema: Schema = new Schema(
  {
    questionId: {
      type: String,
      required: true,
      unique: true,
      default: () => uuidv4(),
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'multi-select-radio',
        'checkbox',
        'single-word',
        'multi-line',
        'rating',
        'yes-no',
        'date-time',
        'numeric',
      ],
      index: true,
    },
    text: {
      type: String,
      required: true,
    },
    options: {
      type: [String],
      default: undefined,
    },
    validation: {
      type: Schema.Types.Mixed,
      default: {},
    },
    order: {
      type: Number,
      required: true,
      index: true,
    },
    required: {
      type: Boolean,
      default: true,
    },
    config: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Index for ordering questions
QuestionSchema.index({ order: 1 });

export default mongoose.model<IQuestion>('Question', QuestionSchema);

