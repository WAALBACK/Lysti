// OCR related type definitions

export interface OCRResult {
  text: string;
  confidence: number;
  words: Array<{
    text: string;
    confidence: number;
    bbox: {
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    };
  }>;
  lines: Array<{
    text: string;
    confidence: number;
    bbox: {
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    };
  }>;
  paragraphs: Array<{
    text: string;
    confidence: number;
    bbox: {
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    };
  }>;
}

export interface OCRProgress {
  status: string;
  progress: number;
  userJobId?: string;
}

export interface ImagePreprocessingOptions {
  resize?: {
    width?: number;
    height?: number;
    maintainAspectRatio?: boolean;
  };
  contrast?: number; // -100 to 100
  brightness?: number; // -100 to 100
  blur?: number; // 0 to 10
  sharpen?: boolean;
  grayscale?: boolean;
  threshold?: number; // 0 to 255 for binary threshold
}

export interface StructuredData {
  prices: string[];
  percentages: string[];
  titles: string[];
  descriptions: string[];
  metadata: Record<string, string>;
}

export interface ConfidenceScores {
  overall: number;
  text: number;
  structure: number;
  readability: number;
}

export interface UploadedFile {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  result?: {
    text: string;
    confidence: number;
    structuredData: StructuredData;
    confidenceScores: ConfidenceScores;
    rawOCRResult: OCRResult;
    extractedAt: string;
    fileName: string;
    fileSize: number;
    error?: string;
  };
  error?: string;
}