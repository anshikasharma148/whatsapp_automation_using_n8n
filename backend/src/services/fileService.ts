import File, { IFile } from '../models/File';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '10485760', 10); // 10MB default

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export interface FileUploadData {
  sessionId: string;
  phoneNumber: string;
  fileName: string;
  fileType: string;
  fileBuffer: Buffer;
  fileSize: number;
  metadata?: Record<string, any>;
}

export interface FileUploadResult {
  success: boolean;
  message: string;
  file?: IFile;
}

/**
 * Save uploaded file
 */
export const saveFile = async (data: FileUploadData): Promise<FileUploadResult> => {
  try {
    // Validate file size
    if (data.fileSize > MAX_FILE_SIZE) {
      return {
        success: false,
        message: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE} bytes`,
      };
    }

    // Generate unique file ID
    const fileId = uuidv4();
    const fileExtension = path.extname(data.fileName);
    const savedFileName = `${fileId}${fileExtension}`;
    const filePath = path.join(UPLOAD_DIR, savedFileName);

    // Save file to disk
    fs.writeFileSync(filePath, data.fileBuffer);

    // Create file URL (in production, this would be a CDN URL)
    const fileUrl = `/api/files/${fileId}`;

    // Save file metadata to database
    const file = new File({
      fileId,
      sessionId: data.sessionId,
      phoneNumber: data.phoneNumber,
      fileName: data.fileName,
      fileType: data.fileType,
      fileUrl,
      fileSize: data.fileSize,
      metadata: data.metadata || {},
    });

    await file.save();

    logger.info(`File saved: ${fileId} for session ${data.sessionId}`);

    return {
      success: true,
      message: 'File uploaded successfully',
      file,
    };
  } catch (error: any) {
    logger.error('Error saving file:', error);
    return {
      success: false,
      message: error.message || 'Failed to save file',
    };
  }
};

/**
 * Get file by ID
 */
export const getFileById = async (fileId: string): Promise<IFile | null> => {
  try {
    return await File.findOne({ fileId });
  } catch (error: any) {
    logger.error('Error fetching file by ID:', error);
    throw new Error(`Failed to fetch file: ${error.message}`);
  }
};

/**
 * Get file path on disk
 */
export const getFilePath = (fileId: string, fileExtension: string): string => {
  const fileName = `${fileId}${fileExtension}`;
  return path.join(UPLOAD_DIR, fileName);
};

/**
 * Check if file exists on disk
 */
export const fileExists = (filePath: string): boolean => {
  return fs.existsSync(filePath);
};

/**
 * Delete file from disk and database
 */
export const deleteFile = async (fileId: string): Promise<boolean> => {
  try {
    const file = await getFileById(fileId);
    if (!file) {
      return false;
    }

    // Extract extension from original filename
    const fileExtension = path.extname(file.fileName);
    const filePath = getFilePath(fileId, fileExtension);

    // Delete from disk
    if (fileExists(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    await File.deleteOne({ fileId });

    logger.info(`File deleted: ${fileId}`);
    return true;
  } catch (error: any) {
    logger.error('Error deleting file:', error);
    throw new Error(`Failed to delete file: ${error.message}`);
  }
};

/**
 * Get all files for a session
 */
export const getSessionFiles = async (sessionId: string): Promise<IFile[]> => {
  try {
    return await File.find({ sessionId }).sort({ uploadedAt: -1 });
  } catch (error: any) {
    logger.error('Error fetching session files:', error);
    throw new Error(`Failed to fetch files: ${error.message}`);
  }
};

/**
 * Get all files for a phone number
 */
export const getUserFiles = async (phoneNumber: string): Promise<IFile[]> => {
  try {
    return await File.find({ phoneNumber }).sort({ uploadedAt: -1 });
  } catch (error: any) {
    logger.error('Error fetching user files:', error);
    throw new Error(`Failed to fetch user files: ${error.message}`);
  }
};

