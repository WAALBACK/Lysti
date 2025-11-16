'use client';

import { useState, useCallback } from 'react';
import { ocrService } from '@/services/ocrService';
import { UploadedFile } from '@/types/ocr';

interface UseFileUploadOptions {
  onUploadComplete?: (file: UploadedFile) => void;
  onUploadError?: (file: UploadedFile, error: string) => void;
  onAllUploadsComplete?: (files: UploadedFile[]) => void;
}

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export function useFileUpload(options: UseFileUploadOptions = {}) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const generateFileId = useCallback(() => {
    return `file_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }, []);

  const createFilePreview = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          resolve(e.target.result as string);
        } else {
          reject(new Error('Failed to create file preview'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }, []);

  const simulateUpload = useCallback(async (
    file: UploadedFile,
    onProgress: (progress: UploadProgress) => void
  ): Promise<void> => {
    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 100));
      onProgress({
        loaded: i,
        total: 100,
        percentage: i
      });
    }
  }, []);

  const processWithOCR = useCallback(async (
    file: UploadedFile,
    onProgress: (progress: UploadProgress) => void
  ): Promise<any> => {
    try {
      // Extract text using OCR service
      const ocrResult = await ocrService.extractText(file.file, {
        preprocessing: {
          grayscale: true,
          brightness: 10,
          contrast: 20,
          sharpen: true
        },
        onProgress: (progress) => {
          onProgress({
            loaded: Math.round(progress.progress * 100),
            total: 100,
            percentage: Math.round(progress.progress * 100)
          });
        }
      });

      // Clean and structure the extracted text
      const cleanedText = ocrService.cleanExtractedText(ocrResult.text);
      const structuredData = ocrService.extractStructuredData({
        ...ocrResult,
        text: cleanedText
      });
      const confidenceScores = ocrService.getConfidenceScore(ocrResult);

      return {
        text: cleanedText,
        confidence: ocrResult.confidence / 100, // Convert to 0-1 range
        structuredData,
        confidenceScores,
        rawOCRResult: ocrResult,
        extractedAt: new Date().toISOString(),
        fileName: file.file.name,
        fileSize: file.file.size
      };

    } catch (error) {
      console.error('OCR processing failed:', error);
      
      // Return error result
      return {
        text: '',
        confidence: 0,
        error: error instanceof Error ? error.message : 'OCR processing failed',
        extractedAt: new Date().toISOString(),
        fileName: file.file.name,
        fileSize: file.file.size
      };
    }
  }, []);

  const uploadFile = useCallback(async (uploadedFile: UploadedFile) => {
    try {
      // Update status to uploading
      setUploadedFiles((prev: UploadedFile[]) => 
        prev.map((f: UploadedFile) => f.id === uploadedFile.id ? { ...f, status: 'uploading' as const, progress: 0 } : f)
      );

      // Simulate upload
      await simulateUpload(uploadedFile, (progress: UploadProgress) => {
        setUploadedFiles((prev: UploadedFile[]) => 
          prev.map((f: UploadedFile) => f.id === uploadedFile.id ? { ...f, progress: progress.percentage } : f)
        );
      });

      // Update status to processing
      setUploadedFiles((prev: UploadedFile[]) => 
        prev.map((f: UploadedFile) => f.id === uploadedFile.id ? { ...f, status: 'processing' as const, progress: 0 } : f)
      );

      // Process with OCR
      const result = await processWithOCR(uploadedFile, (progress: UploadProgress) => {
        setUploadedFiles((prev: UploadedFile[]) => 
          prev.map((f: UploadedFile) => f.id === uploadedFile.id ? { ...f, progress: progress.percentage } : f)
        );
      });

      // Update status to completed
      setUploadedFiles((prev: UploadedFile[]) => 
        prev.map((f: UploadedFile) => f.id === uploadedFile.id ? { 
          ...f, 
          status: 'completed' as const, 
          progress: 100,
          result 
        } : f)
      );

      options.onUploadComplete?.(uploadedFile);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      
      setUploadedFiles((prev: UploadedFile[]) => 
        prev.map((f: UploadedFile) => f.id === uploadedFile.id ? { 
          ...f, 
          status: 'error' as const, 
          error: errorMessage 
        } : f)
      );

      options.onUploadError?.(uploadedFile, errorMessage);
    }
  }, [simulateUpload, processWithOCR, options]);

  const addFiles = useCallback(async (files: File[]) => {
    setIsUploading(true);

    try {
      // Create uploaded file objects with previews
      const newUploadedFiles: UploadedFile[] = await Promise.all(
        files.map(async (file) => {
          const preview = await createFilePreview(file);
          return {
            id: generateFileId(),
            file,
            preview,
            status: 'pending' as const,
            progress: 0
          };
        })
      );

      // Add to state
      setUploadedFiles((prev: UploadedFile[]) => [...prev, ...newUploadedFiles]);

      // Start uploading each file
      const uploadPromises = newUploadedFiles.map(uploadFile);
      await Promise.all(uploadPromises);

      // Check if all uploads are complete
      const allComplete = newUploadedFiles.every((f: UploadedFile) => f.status === 'completed');
      if (allComplete) {
        options.onAllUploadsComplete?.(newUploadedFiles);
      }

    } catch (error) {
      console.error('Error adding files:', error);
    } finally {
      setIsUploading(false);
    }
  }, [createFilePreview, generateFileId, uploadFile, options]);

  const removeFile = useCallback((fileId: string) => {
    setUploadedFiles((prev: UploadedFile[]) => prev.filter((f: UploadedFile) => f.id !== fileId));
  }, []);

  const retryUpload = useCallback(async (fileId: string) => {
    const file = uploadedFiles.find((f: UploadedFile) => f.id === fileId);
    if (file && file.status === 'error') {
      await uploadFile(file);
    }
  }, [uploadedFiles, uploadFile]);

  const clearAllFiles = useCallback(() => {
    setUploadedFiles([]);
  }, []);

  const getUploadStats = useCallback(() => {
    const total = uploadedFiles.length;
    const completed = uploadedFiles.filter((f: UploadedFile) => f.status === 'completed').length;
    const failed = uploadedFiles.filter((f: UploadedFile) => f.status === 'error').length;
    const inProgress = uploadedFiles.filter((f: UploadedFile) => 
      f.status === 'uploading' || f.status === 'processing'
    ).length;

    return {
      total,
      completed,
      failed,
      inProgress,
      completionRate: total > 0 ? (completed / total) * 100 : 0
    };
  }, [uploadedFiles]);

  return {
    uploadedFiles,
    isUploading,
    addFiles,
    removeFile,
    retryUpload,
    clearAllFiles,
    getUploadStats
  };
}