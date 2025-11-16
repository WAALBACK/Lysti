/**
 * Unit tests for OCR Service
 * Tests text extraction, image preprocessing, and data validation
 * @jest-environment jsdom
 */

// Mock Tesseract.js
const mockWorker = {
  recognize: jest.fn(),
  setParameters: jest.fn(),
  terminate: jest.fn(),
};

const mockCreateWorker = jest.fn().mockResolvedValue(mockWorker);

jest.mock('tesseract.js', () => ({
  createWorker: mockCreateWorker,
}));

// Import after mocking
const { OCRService } = require('../dashboard/src/services/ocrService.ts');

describe('OCR Service', () => {
  let ocrService;
  let mockFile;
  let mockCanvas;
  let mockContext;

  beforeEach(() => {
    ocrService = new OCRService();
    
    // Mock file
    mockFile = new File(['test'], 'test.png', { type: 'image/png' });
    Object.defineProperty(mockFile, 'size', { value: 1024 });

    // Mock canvas and context
    mockContext = {
      drawImage: jest.fn(),
      getImageData: jest.fn().mockReturnValue({
        data: new Uint8ClampedArray(400), // 10x10 RGBA
        width: 10,
        height: 10,
      }),
      putImageData: jest.fn(),
    };

    mockCanvas = {
      getContext: jest.fn().mockReturnValue(mockContext),
      toDataURL: jest.fn().mockReturnValue('data:image/png;base64,test'),
      width: 0,
      height: 0,
    };

    // Mock DOM methods
    document.createElement = jest.fn().mockImplementation((tagName) => {
      if (tagName === 'canvas') {
        return mockCanvas;
      }
      return document.createElement.call(document, tagName);
    });

    // Mock FileReader
    global.FileReader = class {
      readAsDataURL() {
        setTimeout(() => {
          this.onload({ target: { result: 'data:image/png;base64,test' } });
        }, 0);
      }
    };

    // Mock Image
    global.Image = class {
      constructor() {
        setTimeout(() => {
          this.width = 100;
          this.height = 100;
          this.onload();
        }, 0);
      }
    };

    // Reset mocks
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    test('should initialize worker successfully', async () => {
      mockCreateWorker.mockResolvedValueOnce(mockWorker);
      mockWorker.setParameters.mockResolvedValueOnce(undefined);

      const result = await ocrService.extractText(mockFile);

      expect(mockCreateWorker).toHaveBeenCalledWith('eng', 1, expect.any(Object));
      expect(mockWorker.setParameters).toHaveBeenCalled();
    });

    test('should handle initialization failure', async () => {
      mockCreateWorker.mockRejectedValueOnce(new Error('Init failed'));

      await expect(ocrService.extractText(mockFile)).rejects.toThrow('OCR failed');
    });

    test('should not reinitialize if already initialized', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: {
          text: 'test',
          confidence: 95,
          words: [],
          lines: [],
          paragraphs: [],
        },
      });

      // First call
      await ocrService.extractText(mockFile);
      
      // Second call
      await ocrService.extractText(mockFile);

      // Should only initialize once
      expect(mockCreateWorker).toHaveBeenCalledTimes(1);
    });
  });

  describe('File Validation', () => {
    test('should reject non-image files', async () => {
      const textFile = new File(['test'], 'test.txt', { type: 'text/plain' });

      await expect(ocrService.extractText(textFile)).rejects.toThrow('File must be an image');
    });

    test('should reject files that are too large', async () => {
      const largeFile = new File(['test'], 'test.png', { type: 'image/png' });
      Object.defineProperty(largeFile, 'size', { value: 11 * 1024 * 1024 }); // 11MB

      await expect(ocrService.extractText(largeFile)).rejects.toThrow('Image file too large');
    });

    test('should accept valid image files', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: {
          text: 'test',
          confidence: 95,
          words: [],
          lines: [],
          paragraphs: [],
        },
      });

      const validFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' });
      Object.defineProperty(validFile, 'size', { value: 1024 });

      await expect(ocrService.extractText(validFile)).resolves.toBeDefined();
    });
  });

  describe('Text Extraction', () => {
    beforeEach(() => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
    });

    test('should extract text successfully', async () => {
      const mockResult = {
        data: {
          text: 'Samsung Galaxy A54 5G\\nPrice: ₦250,000\\n20% OFF',
          confidence: 92,
          words: [
            { text: 'Samsung', confidence: 95, bbox: { x0: 10, y0: 10, x1: 80, y1: 30 } },
            { text: 'Galaxy', confidence: 93, bbox: { x0: 85, y0: 10, x1: 140, y1: 30 } },
          ],
          lines: [
            { text: 'Samsung Galaxy A54 5G', confidence: 94, bbox: { x0: 10, y0: 10, x1: 200, y1: 30 } },
          ],
          paragraphs: [
            { text: 'Samsung Galaxy A54 5G\\nPrice: ₦250,000', confidence: 90, bbox: { x0: 10, y0: 10, x1: 200, y1: 60 } },
          ],
        },
      };

      mockWorker.recognize.mockResolvedValue(mockResult);

      const result = await ocrService.extractText(mockFile);

      expect(result).toEqual({
        text: 'Samsung Galaxy A54 5G\\nPrice: ₦250,000\\n20% OFF',
        confidence: 92,
        words: expect.arrayContaining([
          expect.objectContaining({ text: 'Samsung', confidence: 95 }),
        ]),
        lines: expect.arrayContaining([
          expect.objectContaining({ text: 'Samsung Galaxy A54 5G' }),
        ]),
        paragraphs: expect.arrayContaining([
          expect.objectContaining({ text: expect.stringContaining('Samsung Galaxy') }),
        ]),
      });
    });

    test('should handle OCR recognition failure', async () => {
      mockWorker.recognize.mockRejectedValue(new Error('Recognition failed'));

      await expect(ocrService.extractText(mockFile)).rejects.toThrow('OCR failed');
    });

    test('should call progress callback during processing', async () => {
      const progressCallback = jest.fn();
      
      mockWorker.recognize.mockImplementation(() => {
        // Simulate progress updates
        setTimeout(() => {
          mockWorker.setParameters.mock.calls[0][0].logger({
            status: 'recognizing text',
            progress: 0.5,
            userJobId: 'test-job',
          });
        }, 0);
        
        return Promise.resolve({
          data: {
            text: 'test',
            confidence: 95,
            words: [],
            lines: [],
            paragraphs: [],
          },
        });
      });

      await ocrService.extractText(mockFile, {
        onProgress: progressCallback,
      });

      expect(progressCallback).toHaveBeenCalledWith({
        status: 'Processing',
        progress: 0.5,
        userJobId: 'test-job',
      });
    });
  });

  describe('Image Preprocessing', () => {
    test('should preprocess image with resize options', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: { text: 'test', confidence: 95, words: [], lines: [], paragraphs: [] },
      });

      await ocrService.extractText(mockFile, {
        preprocessing: {
          resize: { width: 800, height: 600, maintainAspectRatio: true },
        },
      });

      expect(mockCanvas.width).toBe(600); // Aspect ratio maintained
      expect(mockCanvas.height).toBe(600);
    });

    test('should apply grayscale filter', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: { text: 'test', confidence: 95, words: [], lines: [], paragraphs: [] },
      });

      await ocrService.extractText(mockFile, {
        preprocessing: { grayscale: true },
      });

      expect(mockContext.getImageData).toHaveBeenCalled();
      expect(mockContext.putImageData).toHaveBeenCalled();
    });

    test('should apply brightness and contrast adjustments', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: { text: 'test', confidence: 95, words: [], lines: [], paragraphs: [] },
      });

      await ocrService.extractText(mockFile, {
        preprocessing: {
          brightness: 20,
          contrast: 30,
        },
      });

      expect(mockContext.getImageData).toHaveBeenCalled();
      expect(mockContext.putImageData).toHaveBeenCalled();
    });

    test('should apply threshold for binary conversion', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: { text: 'test', confidence: 95, words: [], lines: [], paragraphs: [] },
      });

      await ocrService.extractText(mockFile, {
        preprocessing: { threshold: 128 },
      });

      expect(mockContext.getImageData).toHaveBeenCalled();
      expect(mockContext.putImageData).toHaveBeenCalled();
    });
  });

  describe('Text Cleaning', () => {
    test('should clean extracted text', () => {
      const dirtyText = '  Samsung   Galaxy\\n\\nA54   5G  ';
      const cleaned = ocrService.cleanExtractedText(dirtyText);
      
      expect(cleaned).toBe('Samsung Galaxy A54 5G');
    });

    test('should fix common OCR character errors', () => {
      const errorText = 'Sarnsung Ga|axy A54 5G';
      const cleaned = ocrService.cleanExtractedText(errorText);
      
      expect(cleaned).toBe('Samsung GaIaxy A54 5G');
    });

    test('should handle context-aware O/0 correction', () => {
      const text = 'Price: 25O,OOO Model: A5O';
      const cleaned = ocrService.cleanExtractedText(text);
      
      expect(cleaned).toBe('Price: 250,000 Model: A50');
    });

    test('should fix punctuation spacing', () => {
      const text = 'Price : ₦250 , 000 . Great product !';
      const cleaned = ocrService.cleanExtractedText(text);
      
      expect(cleaned).toBe('Price: ₦250, 000. Great product!');
    });
  });

  describe('Structured Data Extraction', () => {
    test('should extract prices from text', () => {
      const ocrResult = {
        text: 'Samsung Galaxy A54 5G\\nPrice: ₦250,000\\nOriginal: $500.99\\nDiscount: 20%',
        confidence: 95,
        words: [],
        lines: [],
        paragraphs: [],
      };

      const structured = ocrService.extractStructuredData(ocrResult);

      expect(structured.prices).toContain('₦250,000');
      expect(structured.prices).toContain('$500.99');
      expect(structured.percentages).toContain('20%');
    });

    test('should extract product titles', () => {
      const ocrResult = {
        text: 'Samsung Galaxy A54 5G Smartphone\\nGreat performance and camera\\nPrice: ₦250,000',
        confidence: 95,
        words: [],
        lines: [],
        paragraphs: [],
      };

      const structured = ocrService.extractStructuredData(ocrResult);

      expect(structured.titles).toContain('Samsung Galaxy A54 5G Smartphone');
    });

    test('should extract descriptions', () => {
      const ocrResult = {
        text: 'Samsung Galaxy A54 5G\\nThis smartphone features a powerful processor and excellent camera system for photography enthusiasts.',
        confidence: 95,
        words: [],
        lines: [],
        paragraphs: [],
      };

      const structured = ocrService.extractStructuredData(ocrResult);

      expect(structured.descriptions).toContain(
        'This smartphone features a powerful processor and excellent camera system for photography enthusiasts.'
      );
    });

    test('should extract metadata from high-confidence words', () => {
      const ocrResult = {
        text: 'Samsung Galaxy A54 5G',
        confidence: 95,
        words: [
          { text: 'Brand: Samsung', confidence: 95, bbox: {} },
          { text: 'Model: A54', confidence: 90, bbox: {} },
          { text: 'Size: Large', confidence: 85, bbox: {} },
        ],
        lines: [],
        paragraphs: [],
      };

      const structured = ocrService.extractStructuredData(ocrResult);

      expect(structured.metadata).toHaveProperty('brand: samsung');
      expect(structured.metadata).toHaveProperty('model: a54');
    });
  });

  describe('Confidence Scoring', () => {
    test('should calculate confidence scores', () => {
      const ocrResult = {
        text: 'Samsung Galaxy A54 5G\\nPrice: ₦250,000',
        confidence: 92,
        words: [
          { text: 'Samsung', confidence: 95, bbox: {} },
          { text: 'Galaxy', confidence: 90, bbox: {} },
          { text: 'A54', confidence: 88, bbox: {} },
        ],
        lines: [
          { text: 'Samsung Galaxy A54 5G', confidence: 91, bbox: {} },
          { text: 'Price: ₦250,000', confidence: 89, bbox: {} },
        ],
        paragraphs: [],
      };

      const scores = ocrService.getConfidenceScore(ocrResult);

      expect(scores.overall).toBe(92);
      expect(scores.text).toBe(91); // Average of word confidences
      expect(scores.structure).toBeGreaterThan(0);
      expect(scores.readability).toBeGreaterThan(0);
    });

    test('should handle empty results', () => {
      const ocrResult = {
        text: '',
        confidence: 0,
        words: [],
        lines: [],
        paragraphs: [],
      };

      const scores = ocrService.getConfidenceScore(ocrResult);

      expect(scores.overall).toBe(0);
      expect(scores.text).toBe(0);
      expect(scores.structure).toBe(0);
      expect(scores.readability).toBe(0);
    });
  });

  describe('Worker Management', () => {
    test('should terminate worker', async () => {
      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: { text: 'test', confidence: 95, words: [], lines: [], paragraphs: [] },
      });

      // Initialize by extracting text
      await ocrService.extractText(mockFile);

      // Terminate
      await ocrService.terminate();

      expect(mockWorker.terminate).toHaveBeenCalled();
      expect(ocrService.isReady()).toBe(false);
    });

    test('should check if service is ready', async () => {
      expect(ocrService.isReady()).toBe(false);

      mockCreateWorker.mockResolvedValue(mockWorker);
      mockWorker.setParameters.mockResolvedValue(undefined);
      mockWorker.recognize.mockResolvedValue({
        data: { text: 'test', confidence: 95, words: [], lines: [], paragraphs: [] },
      });

      await ocrService.extractText(mockFile);

      expect(ocrService.isReady()).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle canvas context creation failure', async () => {
      mockCanvas.getContext.mockReturnValue(null);

      await expect(
        ocrService.extractText(mockFile, {
          preprocessing: { grayscale: true },
        })
      ).rejects.toThrow('OCR failed');
    });

    test('should handle image loading failure', async () => {
      global.Image = class {
        constructor() {
          setTimeout(() => {
            this.onerror();
          }, 0);
        }
      };

      await expect(
        ocrService.extractText(mockFile, {
          preprocessing: { resize: { width: 800 } },
        })
      ).rejects.toThrow('OCR failed');
    });

    test('should handle FileReader failure', async () => {
      global.FileReader = class {
        readAsDataURL() {
          setTimeout(() => {
            this.onerror();
          }, 0);
        }
      };

      await expect(
        ocrService.extractText(mockFile, {
          preprocessing: { grayscale: true },
        })
      ).rejects.toThrow('OCR failed');
    });
  });
});