import User, { ConversationState } from '../models/User';
import logger from '../utils/logger';

const SESSION_TIMEOUT_MINUTES = parseInt(process.env.SESSION_TIMEOUT_MINUTES || '30', 10);

/**
 * Check and update session timeout
 */
export const checkSessionTimeout = async (phoneNumber: string): Promise<boolean> => {
  try {
    const user = await User.findOne({ phoneNumber });
    if (!user) {
      return false;
    }

    const now = new Date();
    const lastActivity = user.lastActivity;
    const timeoutMs = SESSION_TIMEOUT_MINUTES * 60 * 1000;
    const timeSinceLastActivity = now.getTime() - lastActivity.getTime();

    if (timeSinceLastActivity > timeoutMs) {
      user.conversationState = 'expired';
      user.lastActivity = now;
      await user.save();
      logger.info(`Session expired for ${phoneNumber}`);
      return true;
    }

    return false;
  } catch (error: any) {
    logger.error('Error checking session timeout:', error);
    return false;
  }
};

/**
 * Update user's last activity timestamp
 */
export const updateLastActivity = async (phoneNumber: string): Promise<void> => {
  try {
    await User.updateOne({ phoneNumber }, { lastActivity: new Date() });
  } catch (error: any) {
    logger.error('Error updating last activity:', error);
  }
};

/**
 * Clean up expired sessions (run periodically)
 */
export const cleanupExpiredSessions = async (): Promise<number> => {
  try {
    const now = new Date();
    const timeoutMs = SESSION_TIMEOUT_MINUTES * 60 * 1000;
    const cutoffTime = new Date(now.getTime() - timeoutMs);

    const result = await User.updateMany(
      {
        lastActivity: { $lt: cutoffTime },
        conversationState: { $ne: 'completed' },
      },
      {
        $set: {
          conversationState: 'expired' as ConversationState,
        },
      }
    );

    logger.info(`Cleaned up ${result.modifiedCount} expired sessions`);
    return result.modifiedCount || 0;
  } catch (error: any) {
    logger.error('Error cleaning up expired sessions:', error);
    return 0;
  }
};

/**
 * Reset user session (for restarting feedback collection)
 */
export const resetSession = async (phoneNumber: string): Promise<boolean> => {
  try {
    const user = await User.findOne({ phoneNumber });
    if (!user) {
      return false;
    }

    user.currentQuestionIndex = 0;
    user.conversationState = 'collecting';
    user.lastActivity = new Date();
    await user.save();

    logger.info(`Session reset for ${phoneNumber}`);
    return true;
  } catch (error: any) {
    logger.error('Error resetting session:', error);
    return false;
  }
};

/**
 * Start periodic session cleanup (call this on server startup)
 */
export const startSessionCleanup = (): NodeJS.Timeout => {
  // Run cleanup every 5 minutes
  const cleanupInterval = 5 * 60 * 1000;

  const interval = setInterval(async () => {
    await cleanupExpiredSessions();
  }, cleanupInterval);

  logger.info('Session cleanup scheduler started');
  return interval;
};

