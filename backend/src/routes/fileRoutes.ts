import { Router } from 'express';
import multer from 'multer';
import { saveFile } from '../services/fileService';
import User from '../models/User';
import logger from '../utils/logger';

const router = Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB default
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/png,image/gif,application/pdf,text/plain').split(',');
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
  },
});

/**
 * POST /api/files/upload
 * Handle file uploads
 */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const { sessionId, phoneNumber } = req.body;

    if (!sessionId || !phoneNumber) {
      return res.status(400).json({ success: false, message: 'Session ID and phone number are required' });
    }

    // Verify session exists and user is authenticated
    const user = await User.findOne({ sessionId, phoneNumber });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (!user.isAuthenticated) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }

    const result = await saveFile({
      sessionId,
      phoneNumber,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileBuffer: req.file.buffer,
      fileSize: req.file.size,
      metadata: {
        uploadedVia: 'api',
      },
    });

    if (!result.success) {
      return res.status(400).json({ success: false, message: result.message });
    }

    return res.json({
      success: true,
      message: 'File uploaded successfully',
      file: result.file,
    });
  } catch (error: any) {
    logger.error('Error uploading file:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

