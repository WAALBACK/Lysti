# AI Service Documentation

## Overview

The AI Service is a core component of the Jumia Seller Optimizer that provides intelligent data extraction and optimization recommendations. It converts raw OCR text into structured product data and generates actionable recommendations based on competitor analysis.

## Features

### 🤖 Intelligent Data Extraction
- Converts OCR text into structured ProductData objects
- Supports multiple currency formats (₦, KSh, EGP, GH₵, MAD, etc.)
- Extracts titles, prices, discounts, ratings, and descriptions
- Provides confidence scoring and validation

### 💡 AI-Powered Recommendations
- Generates optimization suggestions for titles, pricing, and keywords
- Analyzes competitor data to identify gaps and opportunities
- Provides impact metrics for each recommendation
- Calculates overall optimization scores

### 🔧 Multiple AI Providers
- OpenAI GPT integration (configurable)
- Claude API support (configurable)
- Mock provider for development and testing
- Fallback mechanisms for API failures

### ⚡ Performance & Reliability
- Rate limiting to prevent API abuse
- Request retry mechanisms
- Comprehensive error handling
- Performance monitoring and statistics

## Installation

The AI Service is included in the dashboard application. No additional installation is required.

```typescript
import { aiService } from '@/services/aiService';
```

## Configuration

```typescript
import { AIService } from '@/services/aiService';

const aiService = new AIService({
  provider: 'openai', // 'openai' | 'claude' | 'mock'
  apiKey: 'your-api-key', // Required for OpenAI/Claude
  model: 'gpt-3.5-turbo', // Optional: specify model
  maxRetries: 3, // Number of retry attempts
  timeout: 30000 // Request timeout in milliseconds
});
```

## API Reference

### Product Data Extraction

#### `extractProductData(request: AIAnalysisRequest): Promise<AIAnalysisResponse>`

Extracts structured product data from OCR text using AI.

**Parameters:**
```typescript
interface AIAnalysisRequest {
  ocrText: string; // Raw OCR extracted text
  ocrResult: OCRResult; // Complete OCR result with confidence scores
  context?: {
    country?: JumiaCountry; // Target country for currency/locale
    category?: string; // Product category hint
    userProductData?: Partial<ProductData>; // Existing product data
  };
}
```

**Returns:**
```typescript
interface AIAnalysisResponse {
  structuredData: ProductData; // Extracted product information
  confidence: number; // AI confidence score (0-100)
  extractedFields: string[]; // Successfully extracted fields
  warnings: string[]; // Potential issues or uncertainties
}
```

**Example:**
```typescript
const request = {
  ocrText: `Samsung Galaxy A54 5G
₦285,000
Original Price: ₦320,000
11% OFF`,
  ocrResult: ocrResult,
  context: {
    country: 'Nigeria',
    category: 'Electronics'
  }
};

const result = await aiService.extractProductData(request);
console.log(result.structuredData.title); // "Samsung Galaxy A54 5G"
console.log(result.structuredData.price); // 285000
console.log(result.confidence); // 87
```

### Recommendation Generation

#### `generateRecommendations(request: AIRecommendationRequest): Promise<AIRecommendationResponse>`

Generates optimization recommendations based on competitor analysis.

**Parameters:**
```typescript
interface AIRecommendationRequest {
  userProduct: ProductData; // User's product data
  competitors: CompetitorData[]; // Competitor product data
  context?: {
    profitMargin?: number; // Current profit margin
    targetROI?: number; // Target return on investment
  };
}
```

**Returns:**
```typescript
interface AIRecommendationResponse {
  recommendations: OptimizationRecommendation[]; // List of recommendations
  overallScore: number; // Overall optimization score (0-100)
  keyInsights: string[]; // Key insights from analysis
}
```

**Example:**
```typescript
const request = {
  userProduct: {
    title: 'Samsung Galaxy A54',
    price: 300000,
    category: 'Electronics',
    // ... other fields
  },
  competitors: [
    {
      productTitle: 'Samsung Galaxy A54 5G 128GB',
      price: 275000,
      // ... other fields
    }
  ]
};

const result = await aiService.generateRecommendations(request);
result.recommendations.forEach(rec => {
  console.log(`${rec.title}: ${rec.description}`);
});
```

### Data Validation

#### `validateProductData(data: ProductData): ValidationResult`

Validates extracted product data for completeness and accuracy.

**Parameters:**
- `data: ProductData` - Product data to validate

**Returns:**
```typescript
interface ValidationResult {
  isValid: boolean; // Whether data passes validation
  errors: string[]; // List of validation errors
}
```

**Example:**
```typescript
const validation = aiService.validateProductData(productData);
if (!validation.isValid) {
  console.log('Validation errors:', validation.errors);
}
```

### Service Statistics

#### `getStats(): ServiceStats`

Returns service usage statistics and performance metrics.

**Returns:**
```typescript
interface ServiceStats {
  requestCount: number; // Total API requests made
  lastRequestTime: number; // Timestamp of last request
}
```

## Data Models

### ProductData
```typescript
interface ProductData {
  title: string; // Product title
  price: number; // Current price (numeric)
  originalPrice?: number; // Original price if discounted
  discount?: number; // Discount percentage
  category: string; // Product category
  brand?: string; // Brand name
  description?: string; // Product description
  url: string; // Product URL
  sku?: string; // Stock keeping unit
  availability?: 'in_stock' | 'out_of_stock' | 'limited';
  rating?: number; // Product rating (1-5)
  reviewCount?: number; // Number of reviews
  extractedAt: number; // Extraction timestamp
  country: JumiaCountry; // Country/market
}
```

### OptimizationRecommendation
```typescript
interface OptimizationRecommendation {
  id: string; // Unique recommendation ID
  type: 'title' | 'description' | 'pricing' | 'keywords' | 'images';
  priority: 'high' | 'medium' | 'low'; // Recommendation priority
  title: string; // Short recommendation title
  description: string; // Detailed explanation
  currentValue?: string; // Current value
  suggestedValue?: string; // Suggested improvement
  impact: {
    visibility?: number; // Expected visibility improvement (0-100)
    conversion?: number; // Expected conversion improvement (0-100)
    profit?: number; // Expected profit impact (0-100)
  };
  confidence: number; // Confidence in recommendation (0-100)
  reasoning: string; // Why this recommendation helps
}
```

## Error Handling

The AI Service includes comprehensive error handling:

```typescript
try {
  const result = await aiService.extractProductData(request);
  // Handle success
} catch (error) {
  if (error.message.includes('OCR text too short')) {
    // Handle insufficient input
  } else if (error.message.includes('API failed')) {
    // Handle API failures
  } else {
    // Handle other errors
  }
}
```

### Common Error Types

- **`OCR text too short for meaningful analysis`** - Input text is insufficient
- **`AI extraction failed: [reason]`** - AI processing failed
- **`Invalid AI response format`** - API returned malformed data
- **`User product and competitor data required`** - Missing required data for recommendations

## Rate Limiting

The service implements rate limiting to prevent API abuse:

- Minimum 1 second between requests
- Automatic retry with exponential backoff
- Request queuing for concurrent calls

## Best Practices

### 1. Input Validation
```typescript
// Always validate OCR text before processing
if (!ocrText || ocrText.trim().length < 10) {
  throw new Error('OCR text too short');
}
```

### 2. Error Handling
```typescript
// Implement proper error handling
try {
  const result = await aiService.extractProductData(request);
  // Process result
} catch (error) {
  console.error('AI extraction failed:', error);
  // Fallback to manual extraction or show error to user
}
```

### 3. Context Provision
```typescript
// Provide context for better results
const request = {
  ocrText: text,
  ocrResult: ocrResult,
  context: {
    country: 'Nigeria', // Helps with currency detection
    category: 'Electronics', // Improves categorization
  }
};
```

### 4. Validation
```typescript
// Always validate extracted data
const validation = aiService.validateProductData(result.structuredData);
if (!validation.isValid) {
  // Handle validation errors
  console.warn('Data validation failed:', validation.errors);
}
```

## Testing

### Unit Tests
```bash
npm test tests/ai-service.test.js
```

### Integration Tests
The service includes comprehensive integration tests covering:
- Product data extraction accuracy
- Recommendation generation quality
- Error handling scenarios
- Performance benchmarks
- Rate limiting behavior

### Mock Provider
For development and testing, use the mock provider:

```typescript
const aiService = new AIService({ provider: 'mock' });
```

The mock provider simulates AI behavior without external API calls.

## Performance Considerations

### Response Times
- Mock provider: 1-3 seconds (simulated)
- OpenAI API: 2-10 seconds (depending on model)
- Claude API: 1-8 seconds (depending on model)

### Optimization Tips
1. **Use appropriate models**: GPT-3.5-turbo for speed, GPT-4 for accuracy
2. **Batch requests**: Process multiple items together when possible
3. **Cache results**: Store extracted data to avoid re-processing
4. **Validate input**: Check OCR quality before AI processing

## Troubleshooting

### Common Issues

**1. Low Confidence Scores**
- Check OCR text quality
- Ensure sufficient text content
- Verify currency and language formats

**2. API Timeouts**
- Increase timeout configuration
- Check network connectivity
- Verify API key validity

**3. Incorrect Extractions**
- Provide better context information
- Improve OCR preprocessing
- Use higher-quality AI models

**4. Rate Limiting**
- Reduce request frequency
- Implement request queuing
- Use batch processing

## Demo

View the interactive demo at `demo/ai-service-demo.html` to see the AI service in action with:
- Real-time product data extraction
- Recommendation generation
- Performance metrics
- Error handling examples

## Support

For issues or questions about the AI Service:
1. Check the troubleshooting section
2. Review the test cases for examples
3. Examine the demo for usage patterns
4. Consult the API documentation for detailed specifications