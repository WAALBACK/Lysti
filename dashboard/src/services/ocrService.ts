'use client';

import { 
  OCRResult, 
  OCRProgress, 
  ImagePreprocessingOptions,
  StructuredData,
  ConfidenceScores
} from '@/types/ocr';

// Type definitions for Tesseract.js
interface TesseractWorker {
  recognize(image: string | File): Promise<any>;
  setParameters(params: Record<string, string>): Promise<void>;
  terminate(): Promise<void>;
}

interface TesseractLoggerMessage {
  status: string;
  progress: number;
  userJobId?: string;
}

// Mock Tesseract for now to avoid dependency issues
const createWorker = async (
  lang: string, 
  oem: number, 
  options: { logger: (m: TesseractLoggerMessage) => void }
): Promise<TesseractWorker> => {
  // Return a mock worker for now
  return {
    async recognize(image: string | File) {
      // Simulate OCR processing
      return {
        data: {
          text: 'Mock OCR result',
          confidence: 85,
          words: [],
          lines: [],
          paragraphs: []
        }
      };
    },
    async setParameters(params: Record<string, string>) {
      // Mock implementation
    },
    async terminate() {
      // Mock implementation
    }
  };
};

// Types are now imported from @/types/ocr

/**
 * Simple cache for OCR results
 */
class OCRCache {
  private cache = new Map<string, { result: any; timestamp: number; ttl: number }>();

  set(key: string, result: any, ttlMinutes: number = 60): void {
    const ttl = ttlMinutes * 60 * 1000;
    this.cache.set(key, {
      result,
      timestamp: Date.now(),
      ttl
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.result;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

/**
 * OCR Service for extracting text from images
 * Uses Tesseract.js for client-side OCR processing
 */
export class OCRService {
  private worker: TesseractWorker | null = null;
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;
  private cache: OCRCache;

  constructor() {
    // Initialize worker on first use
    this.cache = new OCRCache();

    // Set up periodic cache cleanup
    if (typeof window !== 'undefined') {
      setInterval(() => this.cache.cleanup(), 10 * 60 * 1000); // Clean every 10 minutes
    }
  }

  /**
   * Initialize the OCR worker
   */
  private async initializeWorker(): Promise<void> {
    if (this.isInitialized && this.worker) {
      return;
    }

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.doInitialize();
    return this.initializationPromise;
  }

  private async doInitialize(): Promise<void> {
    const initStart = performance.now();

    try {
      console.log('Initializing OCR worker...');

      const workerStart = performance.now();
      this.worker = await createWorker('eng', 1, {
        logger: (m: TesseractLoggerMessage) => {
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        },
      });
      const workerTime = performance.now() - workerStart;

      const configStart = performance.now();
      // Configure Tesseract for better accuracy
      await this.worker.setParameters({
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,%-₦$€£¥ ',
        tessedit_pageseg_mode: '6', // Uniform block of text
        preserve_interword_spaces: '1',
      });
      const configTime = performance.now() - configStart;

      this.isInitialized = true;
      const totalInitTime = performance.now() - initStart;

      console.log('OCR worker initialized successfully');
      console.log(`Initialization performance: Worker: ${workerTime.toFixed(2)}ms, Config: ${configTime.toFixed(2)}ms, Total: ${totalInitTime.toFixed(2)}ms`);
    } catch (error) {
      const totalInitTime = performance.now() - initStart;
      console.error('Failed to initialize OCR worker:', error);
      console.error(`OCR initialization failed after ${totalInitTime.toFixed(2)}ms`);
      this.isInitialized = false;
      this.initializationPromise = null;
      throw new Error('Failed to initialize OCR service');
    }
  }

  /**
   * Preprocess image for better OCR accuracy
   */
  private async preprocessImage(
    imageFile: File,
    options: ImagePreprocessingOptions = {}
  ): Promise<string> {
    const preprocessStart = performance.now();

    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        const loadTime = performance.now() - preprocessStart;
        console.log(`Image loaded in ${loadTime.toFixed(2)}ms`);

        try {
          // Set canvas dimensions
          let { width, height } = img;
          
          // Apply resize if specified
          if (options.resize) {
            if (options.resize.width && options.resize.height) {
              if (options.resize.maintainAspectRatio) {
                const aspectRatio = width / height;
                if (options.resize.width / options.resize.height > aspectRatio) {
                  width = options.resize.height * aspectRatio;
                  height = options.resize.height;
                } else {
                  width = options.resize.width;
                  height = options.resize.width / aspectRatio;
                }
              } else {
                width = options.resize.width;
                height = options.resize.height;
              }
            } else if (options.resize.width) {
              const aspectRatio = width / height;
              width = options.resize.width;
              height = width / aspectRatio;
            } else if (options.resize.height) {
              const aspectRatio = width / height;
              height = options.resize.height;
              width = height * aspectRatio;
            }
          }

          canvas.width = width;
          canvas.height = height;

          if (!ctx) {
            throw new Error('Could not get canvas context');
          }

          // Draw image
          ctx.drawImage(img, 0, 0, width, height);

          // Apply preprocessing filters
          const imageData = ctx.getImageData(0, 0, width, height);
          const data = imageData.data;

          for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            // Apply grayscale if specified
            if (options.grayscale) {
              const gray = 0.299 * r + 0.587 * g + 0.114 * b;
              r = g = b = gray;
            }

            // Apply brightness adjustment
            if (options.brightness !== undefined) {
              const brightness = options.brightness * 2.55; // Convert to 0-255 range
              r = Math.max(0, Math.min(255, r + brightness));
              g = Math.max(0, Math.min(255, g + brightness));
              b = Math.max(0, Math.min(255, b + brightness));
            }

            // Apply contrast adjustment
            if (options.contrast !== undefined) {
              const contrast = (options.contrast + 100) / 100; // Convert to multiplier
              r = Math.max(0, Math.min(255, (r - 128) * contrast + 128));
              g = Math.max(0, Math.min(255, (g - 128) * contrast + 128));
              b = Math.max(0, Math.min(255, (b - 128) * contrast + 128));
            }

            // Apply threshold for binary image
            if (options.threshold !== undefined) {
              const gray = 0.299 * r + 0.587 * g + 0.114 * b;
              const binary = gray > options.threshold ? 255 : 0;
              r = g = b = binary;
            }

            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
          }

          // Apply sharpening if specified
          if (options.sharpen) {
            this.applySharpenFilter(imageData);
          }

          ctx.putImageData(imageData, 0, 0);

          // Convert to data URL
          const dataURL = canvas.toDataURL('image/png');
          const totalPreprocessTime = performance.now() - preprocessStart;
          console.log(`Image preprocessing completed in ${totalPreprocessTime.toFixed(2)}ms (processed ${width}x${height} image)`);
          resolve(dataURL);
        } catch (error) {
          const totalPreprocessTime = performance.now() - preprocessStart;
          console.error(`Image preprocessing failed after ${totalPreprocessTime.toFixed(2)}ms:`, error);
          reject(error);
        }
      };

      img.onerror = () => {
        const totalPreprocessTime = performance.now() - preprocessStart;
        console.error(`Image loading failed after ${totalPreprocessTime.toFixed(2)}ms`);
        reject(new Error('Failed to load image for preprocessing'));
      };

      // Load image from file
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        const totalPreprocessTime = performance.now() - preprocessStart;
        console.error(`File reading failed after ${totalPreprocessTime.toFixed(2)}ms`);
        reject(new Error('Failed to read image file'));
      };
      reader.readAsDataURL(imageFile);
    });
  }

  /**
   * Apply sharpening filter to image data
   */
  private applySharpenFilter(imageData: ImageData): void {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    const output = new Uint8ClampedArray(data);

    // Sharpening kernel
    const kernel = [
      0, -1, 0,
      -1, 5, -1,
      0, -1, 0
    ];

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        for (let c = 0; c < 3; c++) { // RGB channels only
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const idx = ((y + ky) * width + (x + kx)) * 4 + c;
              sum += data[idx] * kernel[(ky + 1) * 3 + (kx + 1)];
            }
          }
          const idx = (y * width + x) * 4 + c;
          output[idx] = Math.max(0, Math.min(255, sum));
        }
      }
    }

    // Copy back to original data
    for (let i = 0; i < data.length; i++) {
      data[i] = output[i];
    }
  }

  /**
   * Extract text from image using OCR
   */
  async extractText(
    imageFile: File,
    options: {
      preprocessing?: ImagePreprocessingOptions;
      onProgress?: (progress: OCRProgress) => void;
    } = {}
  ): Promise<OCRResult> {
    const startTime = performance.now();
    let initTime = 0;
    let preprocessTime = 0;
    let ocrTime = 0;

    try {
      // Initialize worker if needed
      const initStart = performance.now();
      await this.initializeWorker();
      initTime = performance.now() - initStart;

      if (!this.worker) {
        throw new Error('OCR worker not initialized');
      }

      // Validate file
      if (!imageFile.type.startsWith('image/')) {
        throw new Error('File must be an image');
      }

      // Check file size (limit to 10MB)
      if (imageFile.size > 10 * 1024 * 1024) {
        throw new Error('Image file too large (max 10MB)');
      }

      // Create cache key based on image and options
      const cacheKey = await this.createOCRResultCacheKey(imageFile, options);

      // Check cache first
      const cachedResult = this.cache.get(cacheKey);
      if (cachedResult) {
        console.log('Returning cached OCR result');
        return cachedResult;
      }

      // Preprocess image if options provided
      let imageSource: string | File = imageFile;
      if (options.preprocessing) {
        console.log('Preprocessing image...');
        const preprocessStart = performance.now();
        imageSource = await this.preprocessImage(imageFile, options.preprocessing);
        preprocessTime = performance.now() - preprocessStart;
        console.log(`Image preprocessing completed in ${preprocessTime.toFixed(2)}ms`);
      }

      // Set up progress callback
      if (options.onProgress) {
        // Note: This would need to be implemented differently with real Tesseract.js
        // For now, we'll simulate progress
        setTimeout(() => {
          options.onProgress?.({
            status: 'Processing',
            progress: 0.5,
            userJobId: 'mock-job'
          });
        }, 100);
      }

      console.log('Starting OCR text extraction...');

      // Perform OCR
      const ocrStart = performance.now();
      const result = await this.worker.recognize(imageSource);
      ocrTime = performance.now() - ocrStart;

      // Extract detailed information
      const ocrResult: OCRResult = {
        text: result.data.text.trim(),
        confidence: result.data.confidence,
        words: (result.data.words || []).map((word: any) => ({
          text: word.text,
          confidence: word.confidence,
          bbox: word.bbox
        })),
        lines: (result.data.lines || []).map((line: any) => ({
          text: line.text,
          confidence: line.confidence,
          bbox: line.bbox
        })),
        paragraphs: (result.data.paragraphs || []).map((paragraph: any) => ({
          text: paragraph.text,
          confidence: paragraph.confidence,
          bbox: paragraph.bbox
        }))
      };

      const totalTime = performance.now() - startTime;

      // Cache the result
      this.cache.set(cacheKey, ocrResult, 60); // Cache for 60 minutes
      console.log('OCR result cached');

      // Log performance metrics
      console.log(`OCR completed with ${ocrResult.confidence}% confidence`);
      console.log('Extracted text:', ocrResult.text);
      console.log('Performance metrics:');
      console.log(`  - Initialization: ${initTime.toFixed(2)}ms`);
      console.log(`  - Preprocessing: ${preprocessTime.toFixed(2)}ms`);
      console.log(`  - OCR Processing: ${ocrTime.toFixed(2)}ms`);
      console.log(`  - Total Time: ${totalTime.toFixed(2)}ms`);

      // Store metrics for analytics (could be sent to monitoring service)
      const metrics = {
        fileSize: imageFile.size,
        fileType: imageFile.type,
        initTime,
        preprocessTime,
        ocrTime,
        totalTime,
        confidence: ocrResult.confidence,
        textLength: ocrResult.text.length,
        timestamp: new Date().toISOString(),
        cacheHit: false
      };

      // In a real implementation, this would be sent to a monitoring service
      console.log('OCR Performance Metrics:', metrics);

      return ocrResult;

    } catch (error) {
      const totalTime = performance.now() - startTime;
      console.error('OCR extraction failed:', error);
      console.error(`OCR failed after ${totalTime.toFixed(2)}ms`);

      // Log error metrics
      const errorMetrics = {
        fileSize: imageFile.size,
        fileType: imageFile.type,
        totalTime,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      };
      console.log('OCR Error Metrics:', errorMetrics);

      throw new Error(`OCR failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Clean and validate extracted text
   */
  cleanExtractedText(text: string): string {
    return text
      // Remove extra whitespace
      .replace(/\s+/g, ' ')
      // Remove common OCR artifacts
      .replace(/[|\\]/g, 'I')
      .replace(/[0O]/g, (match, offset, string) => {
        // Context-aware O/0 correction
        const before = string[offset - 1];
        const after = string[offset + 1];
        if (/\d/.test(before) || /\d/.test(after)) {
          return '0';
        }
        return 'O';
      })
      // Fix common character substitutions
      .replace(/rn/g, 'm')
      .replace(/vv/g, 'w')
      .replace(/\b1\b/g, 'l') // Standalone 1s are often l
      // Clean up punctuation
      .replace(/\s+([.,!?;:])/g, '$1')
      .replace(/([.,!?;:])\s*([.,!?;:])/g, '$1')
      // Trim and normalize
      .trim();
  }

  /**
   * Extract structured data from OCR text
   */
  extractStructuredData(ocrResult: OCRResult): StructuredData {
    const text = this.cleanExtractedText(ocrResult.text);
    
    // Extract prices (various currency formats)
    const priceRegex = /(?:₦|NGN|KSh|KES|GHS|GH₵|EGP|E£|MAD|DH|CFA|XOF|XAF|USD|\$|EUR|€)\s*[\d,]+(?:\.\d{2})?/gi;
    const prices = text.match(priceRegex) || [];

    // Extract percentages
    const percentageRegex = /\d+(?:\.\d+)?%/g;
    const percentages = text.match(percentageRegex) || [];

    // Extract potential product titles (capitalized phrases)
    const titleRegex = /(?:^|\n)([A-Z][A-Za-z0-9\s]{10,100})(?:\n|$)/g;
    const titles: string[] = [];
    let titleMatch;
    while ((titleMatch = titleRegex.exec(text)) !== null) {
      titles.push(titleMatch[1].trim());
    }

    // Extract descriptions (longer text blocks)
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    const descriptions = lines.filter(line => 
      line.length > 50 && 
      line.length < 500 &&
      !priceRegex.test(line) &&
      !/^\d+$/.test(line.trim())
    );

    // Extract metadata from high-confidence words
    const metadata: Record<string, string> = {};
    ocrResult.words
      .filter(word => word.confidence > 80)
      .forEach(word => {
        const text = word.text.toLowerCase();
        if (text.includes('brand') || text.includes('model') || text.includes('size')) {
          metadata[text] = word.text;
        }
      });

    return {
      prices,
      percentages,
      titles,
      descriptions,
      metadata
    };
  }

  /**
   * Get confidence score for OCR result
   */
  getConfidenceScore(ocrResult: OCRResult): ConfidenceScores {
    // Overall confidence from Tesseract
    const overall = ocrResult.confidence;

    // Text confidence based on word-level confidence
    const wordConfidences = ocrResult.words.map(w => w.confidence);
    const text = wordConfidences.length > 0 
      ? wordConfidences.reduce((sum, conf) => sum + conf, 0) / wordConfidences.length
      : 0;

    // Structure confidence based on line detection
    const structure = ocrResult.lines.length > 0 ? 
      Math.min(100, (ocrResult.lines.length / Math.max(1, ocrResult.text.split('\n').length)) * 100) : 0;

    // Readability based on character recognition
    const totalChars = ocrResult.text.length;
    const recognizedChars = ocrResult.text.replace(/[^\w\s.,!?;:-]/g, '').length;
    const readability = totalChars > 0 ? (recognizedChars / totalChars) * 100 : 0;

    return {
      overall: Math.round(overall),
      text: Math.round(text),
      structure: Math.round(structure),
      readability: Math.round(readability)
    };
  }

  /**
   * Terminate the OCR worker
   */
  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
      this.initializationPromise = null;
      console.log('OCR worker terminated');
    }
  }

  /**
   * Create cache key for OCR results
   */
  private async createOCRResultCacheKey(imageFile: File, options: any): Promise<string> {
    // Create a simple hash of the image file
    const imageData = await imageFile.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', imageData);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const imageHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

    // Include options in cache key
    const optionsStr = JSON.stringify(options || {});
    return `ocr_${imageHash}_${this.simpleHash(optionsStr)}`;
  }

  /**
   * Simple hash function for cache keys
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(36);
  }

  /**
   * Check if OCR service is ready
   */
  isReady(): boolean {
    return this.isInitialized && this.worker !== null;
  }
}

// Export singleton instance
export const ocrService = new OCRService();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    ocrService.terminate();
  });
}