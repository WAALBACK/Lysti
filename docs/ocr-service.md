# OCR Service Documentation

## Overview

The OCR (Optical Character Recognition) Service is a comprehensive text extraction system built for the Jumia Seller Optimizer. It uses Tesseract.js to extract text from product screenshots and images, with advanced preprocessing capabilities and intelligent data structuring.

## Features

### 🔍 Text Extraction
- **High Accuracy**: Uses Tesseract.js with optimized parameters for product data
- **Multi-language Support**: Primarily configured for English with extensibility for other languages
- **Confidence Scoring**: Provides detailed confidence metrics for extracted text
- **Error Handling**: Robust error handling with meaningful error messages

### 🎨 Image Preprocessing
- **Resize Options**: Intelligent resizing with aspect ratio preservation
- **Enhancement Filters**: Brightness, contrast, and sharpening adjustments
- **Grayscale Conversion**: Improves OCR accuracy for certain image types
- **Binary Thresholding**: Converts images to black and white for better text recognition
- **Noise Reduction**: Built-in filtering to improve text clarity

### 📊 Data Structuring
- **Price Detection**: Extracts prices in multiple currency formats (₦, $, €, £, etc.)
- **Percentage Extraction**: Identifies discount percentages and other numeric values
- **Title Recognition**: Detects product titles and headings
- **Description Parsing**: Extracts longer text blocks and descriptions
- **Metadata Extraction**: Identifies brand names, model numbers, and specifications

### ⚡ Performance Optimization
- **Client-side Processing**: No server dependency, works entirely in the browser
- **Caching**: Intelligent caching to avoid reprocessing identical images
- **Progress Tracking**: Real-time progress updates during processing
- **Memory Management**: Automatic cleanup and worker termination

## Installation

### Dependencies

Add Tesseract.js to your project:

```bash
npm install tesseract.js@^5.0.0
```

### Import

```typescript
import { OCRService, ocrService } from './services/ocrService';
```

## Usage

### Basic Text Extraction

```typescript
import { ocrService } from './services/ocrService';

// Extract text from an image file
const file = document.querySelector('input[type="file"]').files[0];

try {
  const result = await ocrService.extractText(file);
  console.log('Extracted text:', result.text);
  console.log('Confidence:', result.confidence);
} catch (error) {
  console.error('OCR failed:', error.message);
}
```

### Advanced Usage with Preprocessing

```typescript
const result = await ocrService.extractText(file, {
  preprocessing: {
    resize: {
      width: 800,
      height: 600,
      maintainAspectRatio: true
    },
    grayscale: true,
    brightness: 20,
    contrast: 30,
    sharpen: true,
    threshold: 128
  },
  onProgress: (progress) => {
    console.log(`Progress: ${Math.round(progress.progress * 100)}%`);
  }
});
```

### Structured Data Extraction

```typescript
// Extract structured data from OCR results
const structuredData = ocrService.extractStructuredData(result);

console.log('Prices found:', structuredData.prices);
console.log('Percentages:', structuredData.percentages);
console.log('Product titles:', structuredData.titles);
console.log('Descriptions:', structuredData.descriptions);
```

### Confidence Analysis

```typescript
// Get detailed confidence scores
const confidence = ocrService.getConfidenceScore(result);

console.log('Overall confidence:', confidence.overall);
console.log('Text quality:', confidence.text);
console.log('Structure detection:', confidence.structure);
console.log('Readability score:', confidence.readability);
```

## API Reference

### OCRService Class

#### Methods

##### `extractText(file, options?): Promise<OCRResult>`

Extracts text from an image file with optional preprocessing.

**Parameters:**
- `file: File` - Image file to process
- `options?: Object` - Processing options
  - `preprocessing?: ImagePreprocessingOptions` - Image enhancement options
  - `onProgress?: (progress: OCRProgress) => void` - Progress callback

**Returns:** `Promise<OCRResult>`

##### `cleanExtractedText(text: string): string`

Cleans and normalizes extracted text by removing OCR artifacts and fixing common errors.

**Parameters:**
- `text: string` - Raw extracted text

**Returns:** `string` - Cleaned text

##### `extractStructuredData(ocrResult: OCRResult): StructuredData`

Extracts structured data from OCR results.

**Parameters:**
- `ocrResult: OCRResult` - OCR extraction results

**Returns:** `StructuredData` - Parsed structured data

##### `getConfidenceScore(ocrResult: OCRResult): ConfidenceScores`

Calculates detailed confidence metrics for OCR results.

**Parameters:**
- `ocrResult: OCRResult` - OCR extraction results

**Returns:** `ConfidenceScores` - Confidence analysis

##### `terminate(): Promise<void>`

Terminates the OCR worker and cleans up resources.

##### `isReady(): boolean`

Checks if the OCR service is initialized and ready to process images.

### Type Definitions

#### OCRResult

```typescript
interface OCRResult {
  text: string;                    // Extracted text
  confidence: number;              // Overall confidence (0-100)
  words: Array<{                   // Word-level data
    text: string;
    confidence: number;
    bbox: BoundingBox;
  }>;
  lines: Array<{                   // Line-level data
    text: string;
    confidence: number;
    bbox: BoundingBox;
  }>;
  paragraphs: Array<{              // Paragraph-level data
    text: string;
    confidence: number;
    bbox: BoundingBox;
  }>;
}
```

#### ImagePreprocessingOptions

```typescript
interface ImagePreprocessingOptions {
  resize?: {
    width?: number;
    height?: number;
    maintainAspectRatio?: boolean;
  };
  contrast?: number;               // -100 to 100
  brightness?: number;             // -100 to 100
  blur?: number;                   // 0 to 10
  sharpen?: boolean;
  grayscale?: boolean;
  threshold?: number;              // 0 to 255
}
```

#### StructuredData

```typescript
interface StructuredData {
  prices: string[];                // Detected prices
  percentages: string[];           // Detected percentages
  titles: string[];                // Product titles
  descriptions: string[];          // Text descriptions
  metadata: Record<string, string>; // Additional metadata
}
```

#### ConfidenceScores

```typescript
interface ConfidenceScores {
  overall: number;                 // Overall OCR confidence
  text: number;                    // Text quality score
  structure: number;               // Structure detection score
  readability: number;             // Text readability score
}
```

## Best Practices

### Image Quality

1. **Resolution**: Use images with at least 300 DPI for best results
2. **Contrast**: Ensure good contrast between text and background
3. **Lighting**: Avoid shadows and uneven lighting
4. **Orientation**: Ensure text is properly oriented (not rotated)

### Preprocessing Guidelines

1. **Resize**: Scale images to 800-1200px width for optimal processing speed
2. **Grayscale**: Use for black text on white backgrounds
3. **Threshold**: Apply binary threshold for very high contrast images
4. **Brightness/Contrast**: Adjust for poorly lit or low-contrast images

### Performance Optimization

1. **File Size**: Keep images under 10MB for reasonable processing times
2. **Caching**: The service automatically caches results to avoid reprocessing
3. **Worker Management**: Always call `terminate()` when done to free resources
4. **Progress Tracking**: Use progress callbacks for better user experience

### Error Handling

```typescript
try {
  const result = await ocrService.extractText(file);
  
  // Check confidence before using results
  if (result.confidence < 70) {
    console.warn('Low confidence OCR result');
  }
  
  // Validate extracted data
  const structured = ocrService.extractStructuredData(result);
  if (structured.prices.length === 0) {
    console.warn('No prices detected in image');
  }
  
} catch (error) {
  if (error.message.includes('File must be an image')) {
    // Handle invalid file type
  } else if (error.message.includes('too large')) {
    // Handle file size limit
  } else {
    // Handle other OCR errors
  }
}
```

## Integration Examples

### React Component

```typescript
import React, { useState } from 'react';
import { ocrService } from '../services/ocrService';

const OCRUpload: React.FC = () => {
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<OCRResult | null>(null);

  const handleFileUpload = async (file: File) => {
    setProcessing(true);
    try {
      const ocrResult = await ocrService.extractText(file, {
        preprocessing: {
          grayscale: true,
          brightness: 10
        },
        onProgress: (progress) => {
          console.log(`Processing: ${Math.round(progress.progress * 100)}%`);
        }
      });
      
      setResult(ocrResult);
    } catch (error) {
      console.error('OCR failed:', error);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
        disabled={processing}
      />
      {processing && <div>Processing image...</div>}
      {result && (
        <div>
          <h3>Extracted Text:</h3>
          <pre>{result.text}</pre>
          <p>Confidence: {result.confidence}%</p>
        </div>
      )}
    </div>
  );
};
```

### Vue Component

```vue
<template>
  <div>
    <input
      type="file"
      accept="image/*"
      @change="handleFileUpload"
      :disabled="processing"
    />
    <div v-if="processing">Processing image...</div>
    <div v-if="result">
      <h3>Extracted Text:</h3>
      <pre>{{ result.text }}</pre>
      <p>Confidence: {{ result.confidence }}%</p>
    </div>
  </div>
</template>

<script>
import { ocrService } from '../services/ocrService';

export default {
  data() {
    return {
      processing: false,
      result: null
    };
  },
  methods: {
    async handleFileUpload(event) {
      const file = event.target.files[0];
      if (!file) return;

      this.processing = true;
      try {
        this.result = await ocrService.extractText(file);
      } catch (error) {
        console.error('OCR failed:', error);
      } finally {
        this.processing = false;
      }
    }
  }
};
</script>
```

## Testing

The OCR service includes comprehensive unit tests covering:

- Worker initialization and management
- File validation and error handling
- Image preprocessing algorithms
- Text extraction and cleaning
- Structured data parsing
- Confidence score calculation

Run tests with:

```bash
npm test tests/ocr-service.test.js
```

## Demo

A complete demo is available at `demo/ocr-demo.html` showcasing:

- File upload with drag-and-drop
- Real-time preprocessing options
- Progress tracking
- Results visualization
- Confidence analysis
- Structured data extraction

## Troubleshooting

### Common Issues

1. **Low Confidence Results**
   - Try preprocessing with grayscale conversion
   - Adjust brightness and contrast
   - Ensure image has good resolution

2. **No Text Detected**
   - Check if image contains readable text
   - Try different preprocessing options
   - Verify image orientation

3. **Performance Issues**
   - Reduce image size before processing
   - Use appropriate preprocessing options
   - Ensure adequate system memory

4. **Worker Initialization Fails**
   - Check network connectivity (Tesseract downloads language data)
   - Verify browser compatibility
   - Check for JavaScript errors in console

### Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

### Memory Requirements

- Minimum: 2GB RAM
- Recommended: 4GB+ RAM for large images
- Processing time: 2-10 seconds per image depending on size and complexity

## Contributing

When contributing to the OCR service:

1. Maintain backward compatibility
2. Add comprehensive tests for new features
3. Update documentation for API changes
4. Consider performance implications
5. Test with various image types and qualities

## License

This OCR service is part of the Jumia Seller Optimizer project and follows the same licensing terms.