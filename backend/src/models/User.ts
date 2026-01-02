import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

export type ConversationState = 'authenticating' | 'collecting' | 'completed' | 'expired';

export interface IUser extends Document {
  phoneNumber: string;
  isAuthenticated: boolean;
  otpCode?: string;
  otpExpiry?: Date;
  sessionId: string;
  currentQuestionIndex: number;
  conversationState: ConversationState;
  lastActivity: Date;
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    phoneNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    isAuthenticated: {
      type: Boolean,
      default: false,
      index: true,
    },
    otpCode: {
      type: String,
      sparse: true,
    },
    otpExpiry: {
      type: Date,
      sparse: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
      default: () => uuidv4(),
      index: true,
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
    },
    conversationState: {
      type: String,
      enum: ['authenticating', 'collecting', 'completed', 'expired'],
      default: 'authenticating',
      index: true,
    },
    lastActivity: {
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

// Compound index for efficient session lookups
UserSchema.index({ phoneNumber: 1, sessionId: 1 });
UserSchema.index({ sessionId: 1, conversationState: 1 });

export default mongoose.model<IUser>('User', UserSchema);

