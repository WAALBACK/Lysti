'use client';

import React, { useState } from 'react';
import { useFileUpload } from '@/hooks/useFileUpload';
import { aiService } from '@/services/aiService';
import { ProductData, CompetitorData } from '@/types';
import { UploadedFile } from '@/types/ocr';

// Mock icons for now to avoid dependency issues
const DocumentTextIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const ChartBarIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const ArrowPathIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const TrashIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ExclamationTriangleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

interface UploadPageProps {
  onAnalysisComplete?: (results: any[]) => void;
  onAIAnalysisComplete?: (structuredData: ProductData[], competitors: CompetitorData[]) => void;
}

export function UploadPage({ onAnalysisComplete, onAIAnalysisComplete }: UploadPageProps) {
  const [showResults, setShowResults] = useState(false);
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  const [aiResults, setAIResults] = useState<ProductData[]>([]);
  const [aiError, setAIError] = useState<string | null>(null);

  // Helper function to convert OCR results to ProductData
  const convertToProductData = (ocrResult: UploadedFile['result']): ProductData | null => {
    if (!ocrResult) {
      return null;
    }
    
    // Extract basic information from structured data
    const structuredData = ocrResult.structuredData;
    const prices = structuredData.prices;
    const titles = structuredData.titles;
    
    // Parse price from extracted prices
    let price = 0;
    if (prices.length > 0) {
      const priceText = prices[0].replace(/[^\d.,]/g, '').replace(/,/g, '');
      price = parseFloat(priceText) || 0;
    }
    
    // Get title from extracted titles or fallback to first line of text
    const title = titles.length > 0 
      ? titles[0] 
      : ocrResult.text.split('\n')[0]?.trim() || 'Extracted Product';
    
    // Parse discount from percentages
    let discount: number | undefined;
    if (structuredData.percentages.length > 0) {
      const discountText = structuredData.percentages[0].replace('%', '');
      discount = parseFloat(discountText) || undefined;
    }
    
    return {
      title,
      price,
      discount,
      category: 'General', // Could be inferred from text analysis
      url: `extracted-from-${ocrResult.fileName}`,
      extractedAt: Date.parse(ocrResult.extractedAt),
      country: 'Nigeria' // Default, could be detected
    };
  };

  const {
    uploadedFiles,
    isUploading,
    addFiles,
    removeFile,
    retryUpload,
    clearAllFiles,
    getUploadStats
  } = useFileUpload({
    onUploadComplete: (file: UploadedFile) => {
      console.log('Upload completed:', file.file.name);
    },
    onUploadError: (file: UploadedFile, error: string) => {
      console.error('Upload failed:', file.file.name, error);
    },
    onAllUploadsComplete: (files: UploadedFile[]) => {
      console.log('All uploads completed');
      const results = files
        .map(f => f.result ? convertToProductData(f.result) : null)
        .filter((result): result is ProductData => result !== null);
      onAnalysisComplete?.(results);
    }
  });

  const stats = getUploadStats();
  const hasFiles = uploadedFiles.length > 0;
  const hasCompletedFiles = stats.completed > 0;
  const hasFailedFiles = stats.failed > 0;

  const handleRetryAll = async () => {
    const failedFiles = uploadedFiles.filter(f => f.status === 'error');
    for (const file of failedFiles) {
      await retryUpload(file.id);
    }
  };

  const handleAnalyzeResults = () => {
    const completedFiles = uploadedFiles.filter(f => f.status === 'completed');
    const results = completedFiles
      .map(f => f.result ? convertToProductData(f.result) : null)
      .filter((result): result is ProductData => result !== null);
    onAnalysisComplete?.(results);
    setShowResults(true);
  };

  const handleAIAnalysis = async () => {
    setIsProcessingAI(true);
    setAIError(null);

    try {
      const completedFiles = uploadedFiles.filter(f => f.status === 'completed' && f.result);
      const structuredData: ProductData[] = [];

      console.log(`Processing ${completedFiles.length} files with AI...`);

      for (const file of completedFiles) {
        if (!file.result) continue;

        try {
          console.log(`Processing file: ${file.file.name}`);

          // Create AI analysis request
          const aiRequest = {
            ocrText: file.result.text,
            ocrResult: file.result.rawOCRResult,
            context: {
              country: 'Nigeria' as const, // Default to Nigeria, could be configurable
              category: 'Electronics' // Could be inferred or user-selected
            }
          };

          // Extract structured data using AI
          const aiResponse = await aiService.extractProductData(aiRequest);

          console.log(`AI extraction completed for ${file.file.name}:`, aiResponse);

          // Validate the extracted data
          const validation = aiService.validateProductData(aiResponse.structuredData);
          if (!validation.isValid) {
            console.warn(`Validation failed for ${file.file.name}:`, validation.errors);
          }

          // Add metadata about the extraction
          const enhancedData: ProductData = {
            ...aiResponse.structuredData,
            id: file.id,
            url: aiResponse.structuredData.url || `extracted-from-${file.file.name}`,
            extractedAt: aiResponse.structuredData.extractedAt || Date.now()
          };

          structuredData.push(enhancedData);

        } catch (error) {
          console.error(`AI processing failed for ${file.file.name}:`, error);
          // Continue processing other files even if one fails
        }
      }

      console.log(`AI processing completed. Extracted ${structuredData.length} products.`);
      setAIResults(structuredData);

      // Convert to competitor data format for analysis
      const competitors: CompetitorData[] = structuredData.map((product, index) => ({
        id: product.id || `competitor-${index}`,
        productTitle: product.title,
        price: product.price,
        originalPrice: product.originalPrice,
        discount: product.discount,
        rating: product.rating,
        reviewCount: product.reviewCount,
        seller: product.brand || 'Unknown Seller',
        url: product.url,
        images: product.images,
        extractedAt: product.extractedAt,
        similarity: 85 + Math.random() * 15 // Mock similarity score
      }));

      // Notify parent component
      onAIAnalysisComplete?.(structuredData, competitors);

    } catch (error) {
      console.error('AI analysis failed:', error);
      setAIError(error instanceof Error ? error.message : 'AI analysis failed');
    } finally {
      setIsProcessingAI(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Competitor Analysis Upload
        </h1>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          Upload screenshots of competitor products to get AI-powered insights and recommendations
        </p>
      </div>

      {/* Upload Stats */}
      {hasFiles && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Upload Progress
            </h3>
            <div className="flex space-x-2">
              {hasFailedFiles && (
                <button
                  onClick={handleRetryAll}
                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                >
                  <ArrowPathIcon className="h-4 w-4 mr-1" />
                  Retry Failed
                </button>
              )}
              <button
                onClick={clearAllFiles}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <TrashIcon className="h-4 w-4 mr-1" />
                Clear All
              </button>
            </div>
          </div>

          {/* Progress Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats.total}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Total Files
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {stats.completed}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Completed
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {stats.inProgress}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                In Progress
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {stats.failed}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Failed
              </div>
            </div>
          </div>

          {/* Overall Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-1">
              <span>Overall Progress</span>
              <span>{Math.round(stats.completionRate)}%</span>
            </div>
            <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${stats.completionRate}%` }}
              />
            </div>
          </div>

          {/* Action Buttons */}
          {hasCompletedFiles && (
            <div className="flex justify-center space-x-4">
              <button
                onClick={handleAnalyzeResults}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <ChartBarIcon className="h-4 w-4 mr-2" />
                View OCR Results ({stats.completed} files)
              </button>
              <button
                onClick={handleAIAnalysis}
                disabled={isProcessingAI}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isProcessingAI ? (
                  <>
                    <div className="animate-spin h-4 w-4 mr-2 border border-white border-t-transparent rounded-full"></div>
                    Processing with AI...
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    🤖 AI Analysis ({stats.completed} files)
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* File Upload Area */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="relative border-2 border-dashed rounded-lg p-6 transition-colors border-gray-300 hover:border-gray-400">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                const files: File[] = [];
                for (let i = 0; i < e.target.files.length; i++) {
                  files.push(e.target.files[i]);
                }
                addFiles(files);
              }
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />

          <div className="text-center">
            <div className="mx-auto h-12 w-12 text-gray-400 mb-4">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>

            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300">
                Upload files
              </span>
              <span> or drag and drop</span>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              PNG, JPG, JPEG up to 15MB (max 10 files)
            </p>
          </div>
        </div>

        {/* File List */}
        {uploadedFiles.length > 0 && (
          <div className="mt-6 space-y-3">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">
              Uploaded Files ({uploadedFiles.length})
            </h4>

            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={file.preview}
                    alt={file.file.name}
                    className="h-10 w-10 object-cover rounded"
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {file.file.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {(file.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Status indicator */}
                  <div className="flex items-center space-x-2">
                    {file.status === 'pending' && (
                      <span className="text-xs text-gray-500">Pending</span>
                    )}
                    {file.status === 'uploading' && (
                      <div className="flex items-center space-x-1">
                        <div className="animate-spin h-3 w-3 border border-blue-600 border-t-transparent rounded-full"></div>
                        <span className="text-xs text-blue-600">{file.progress}%</span>
                      </div>
                    )}
                    {file.status === 'processing' && (
                      <div className="flex items-center space-x-1">
                        <div className="animate-pulse h-3 w-3 bg-yellow-500 rounded-full"></div>
                        <span className="text-xs text-yellow-600">Processing</span>
                      </div>
                    )}
                    {file.status === 'completed' && (
                      <div className="flex items-center space-x-1">
                        <div className="h-3 w-3 bg-green-500 rounded-full"></div>
                        <span className="text-xs text-green-600">Complete</span>
                      </div>
                    )}
                    {file.status === 'error' && (
                      <div className="flex items-center space-x-1">
                        <div className="h-3 w-3 bg-red-500 rounded-full"></div>
                        <span className="text-xs text-red-600">Error</span>
                      </div>
                    )}
                  </div>

                  {/* Remove button */}
                  <button
                    onClick={() => removeFile(file.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Processing Status */}
      {isUploading && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="animate-spin h-5 w-5 text-blue-600">
                <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">
                Processing uploads...
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Please wait while we analyze your images and extract product information.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* OCR Results Preview */}
      {showResults && hasCompletedFiles && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <CheckCircleIcon className="h-6 w-6 text-green-500 mr-2" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              OCR Analysis Complete
            </h3>
          </div>

          <div className="space-y-4">
            {uploadedFiles
              .filter(f => f.status === 'completed')
              .map((file) => (
                <div
                  key={file.id}
                  className="flex items-start space-x-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <img
                    src={file.preview}
                    alt={file.file.name}
                    className="h-20 w-20 object-cover rounded-md"
                  />
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white">
                      {file.file.name}
                    </h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Extracted text: {file.result?.text?.substring(0, 100) || 'No text found'}
                      {file.result?.text && file.result.text.length > 100 && '...'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                      Confidence: {file.result?.confidence ? `${Math.round(file.result.confidence * 100)}%` : 'N/A'}
                    </p>
                  </div>
                </div>
              ))}
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                const results = uploadedFiles
                  .filter(f => f.status === 'completed' && f.result)
                  .map(f => convertToProductData(f.result))
                  .filter((result): result is ProductData => result !== null);
                onAnalysisComplete?.(results);
              }}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              <DocumentTextIcon className="h-5 w-5 mr-2" />
              Generate OCR Report
            </button>
          </div>
        </div>
      )}

      {/* AI Processing Status */}
      {isProcessingAI && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="animate-spin h-5 w-5 text-green-600">
                <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800 dark:text-green-200">
                🤖 AI Analysis in Progress...
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300">
                Our AI is extracting structured product data from your images. This may take a few moments.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* AI Error Display */}
      {aiError && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                AI Analysis Failed
              </h3>
              <p className="text-sm text-red-700 dark:text-red-300">
                {aiError}
              </p>
              <button
                onClick={handleAIAnalysis}
                className="mt-2 text-sm text-red-600 dark:text-red-400 hover:text-red-500 underline"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Results Display */}
      {aiResults.length > 0 && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
          <div className="flex items-center mb-4">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h3 className="ml-2 text-lg font-medium text-gray-900 dark:text-white">
              🤖 AI Analysis Complete
            </h3>
            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              {aiResults.length} products extracted
            </span>
          </div>

          <div className="space-y-4">
            {aiResults.map((product, index) => (
              <div
                key={product.id || index}
                className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-700"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white">
                      {product.title}
                    </h4>
                    <div className="mt-2 space-y-1">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Price:</span> KSh{product.price.toLocaleString()}
                        {product.originalPrice && (
                          <span className="ml-2 text-gray-500 line-through">
                            KSh{product.originalPrice.toLocaleString()}
                          </span>
                        )}
                        {product.discount && (
                          <span className="ml-2 text-green-600 font-medium">
                            -{product.discount}%
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Category:</span> {product.category}
                      </p>
                      {product.description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          <span className="font-medium">Description:</span> {product.description.substring(0, 100)}...
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                // Generate competitor analysis report
                console.log('Generating competitor analysis report...');
              }}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 transition-colors"
            >
              <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Generate Competitor Analysis Report
            </button>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
          How to get the best results
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">
              📸 Image Quality
            </h4>
            <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <li>• Use high-resolution screenshots</li>
              <li>• Ensure text is clearly readable</li>
              <li>• Avoid blurry or distorted images</li>
              <li>• Include the full product listing</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-gray-900 dark:text-white mb-2">
              🎯 What to Include
            </h4>
            <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <li>• Product title and description</li>
              <li>• Price and discount information</li>
              <li>• Ratings and reviews</li>
              <li>• Seller information</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}