import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export interface IResponse extends Document {
  responseId: string;
  sessionId: string;
  phoneNumber: string;
  questionId: string;
  answer: any;
  timestamp: Date;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const ResponseSchema: Schema = new Schema(
  {
    responseId: {
      type: String,
      required: true,
      unique: true,
      default: () => uuidv4(),
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      index: true,
    },
    questionId: {
      type: String,
      required: true,
      index: true,
    },
    answer: {
      type: Schema.Types.Mixed,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
ResponseSchema.index({ sessionId: 1, questionId: 1 });
ResponseSchema.index({ phoneNumber: 1, timestamp: -1 });
ResponseSchema.index({ sessionId: 1, timestamp: -1 });

export default mongoose.model<IResponse>('Response', ResponseSchema);

