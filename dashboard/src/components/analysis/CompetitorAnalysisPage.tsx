'use client';

import React, { useState } from 'react';
import { UploadPage } from '@/components/upload/UploadPage';
import { CompetitorComparisonTable } from '@/components/comparison/CompetitorComparisonTable';
import { RecommendationPanel } from '@/components/recommendations/RecommendationPanel';
import { ProductData, CompetitorData, OptimizationRecommendation } from '@/types';

interface CompetitorAnalysisPageProps {
  userProduct?: ProductData;
}

export function CompetitorAnalysisPage({ userProduct }: CompetitorAnalysisPageProps) {
  const [analysisResults, setAnalysisResults] = useState<ProductData[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorData[]>([]);
  const [selectedCompetitor, setSelectedCompetitor] = useState<CompetitorData | null>(null);
  const [currentStep, setCurrentStep] = useState<'upload' | 'compare' | 'recommendations'>('upload');
  const [appliedRecommendations, setAppliedRecommendations] = useState<OptimizationRecommendation[]>([]);

  // Default user product for demo purposes
  const defaultUserProduct: ProductData = {
    title: 'Samsung Galaxy A54 5G 128GB',
    price: 250000,
    originalPrice: 280000,
    discount: 10.7,
    category: 'Electronics',
    url: 'https://jumia.com.ng/user-product',
    extractedAt: Date.now(),
    country: 'Nigeria'
  };

  const currentUserProduct = userProduct || defaultUserProduct;

  const handleAnalysisComplete = (results: ProductData[]) => {
    console.log('OCR Analysis completed:', results);
    setAnalysisResults(results);
  };

  const handleAIAnalysisComplete = (structuredData: ProductData[], competitorData: CompetitorData[]) => {
    console.log('AI Analysis completed:', { structuredData, competitorData });
    setCompetitors(competitorData);
    setCurrentStep('compare');
  };

  const handleCompetitorSelect = (competitor: CompetitorData) => {
    setSelectedCompetitor(competitor);
    console.log('Selected competitor:', competitor);
  };

  const handleBackToUpload = () => {
    setCurrentStep('upload');
    setSelectedCompetitor(null);
  };

  const handleViewRecommendations = () => {
    setCurrentStep('recommendations');
  };

  const handleBackToComparison = () => {
    setCurrentStep('compare');
  };

  const handleRecommendationApply = (recommendation: OptimizationRecommendation) => {
    setAppliedRecommendations(prev => [...prev, recommendation]);
    console.log('Applied recommendation:', recommendation);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Competitor Analysis
              </h1>
              <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
                Upload competitor screenshots and compare with your product
              </p>
            </div>
            
            {/* Step Indicator */}
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 ${
                currentStep === 'upload' ? 'text-blue-600' : 'text-gray-400'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep === 'upload' 
                    ? 'bg-blue-600 text-white' 
                    : competitors.length > 0 
                      ? 'bg-green-600 text-white' 
                      : 'bg-gray-300 text-gray-600'
                }`}>
                  {competitors.length > 0 ? '✓' : '1'}
                </div>
                <span className="text-sm font-medium">Upload & Process</span>
              </div>
              
              <div className="w-8 h-0.5 bg-gray-300"></div>
              
              <div className={`flex items-center space-x-2 ${
                currentStep === 'compare' ? 'text-blue-600' : 'text-gray-400'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep === 'compare' 
                    ? 'bg-blue-600 text-white' 
                    : competitors.length > 0 
                      ? 'bg-green-600 text-white' 
                      : 'bg-gray-300 text-gray-600'
                }`}>
                  {competitors.length > 0 && currentStep !== 'compare' ? '✓' : '2'}
                </div>
                <span className="text-sm font-medium">Compare & Analyze</span>
              </div>
              
              <div className="w-8 h-0.5 bg-gray-300"></div>
              
              <div className={`flex items-center space-x-2 ${
                currentStep === 'recommendations' ? 'text-blue-600' : 'text-gray-400'
              }`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep === 'recommendations' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-300 text-gray-600'
                }`}>
                  3
                </div>
                <span className="text-sm font-medium">AI Recommendations</span>
              </div>
            </div>
          </div>
        </div>

        {/* User Product Summary */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 mb-8">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Your Product
          </h2>
          <div className="flex items-start space-x-4">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-600 rounded-lg flex items-center justify-center">
              <span className="text-gray-400 text-sm">📱</span>
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-gray-900 dark:text-white">
                {currentUserProduct.title}
              </h3>
              <div className="mt-2 flex items-center space-x-4 text-sm text-gray-600 dark:text-gray-400">
                <span>Price: KSh{currentUserProduct.price.toLocaleString()}</span>
                {currentUserProduct.originalPrice && (
                  <span>Original: KSh{currentUserProduct.originalPrice.toLocaleString()}</span>
                )}
                {currentUserProduct.discount && (
                  <span className="text-green-600">-{currentUserProduct.discount}%</span>
                )}
                <span>Category: {currentUserProduct.category}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        {currentStep === 'upload' ? (
          <UploadPage
            onAnalysisComplete={handleAnalysisComplete}
            onAIAnalysisComplete={handleAIAnalysisComplete}
          />
        ) : currentStep === 'compare' ? (
          <div className="space-y-8">
            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackToUpload}
                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Upload
              </button>
              
              <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {competitors.length} competitor{competitors.length !== 1 ? 's' : ''} found
                </div>
                <button
                  onClick={handleViewRecommendations}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 transition-colors"
                >
                  <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                   Get AI Recommendations
                </button>
              </div>
            </div>

            {/* Comparison Table */}
            <CompetitorComparisonTable
              userProduct={currentUserProduct}
              competitors={competitors}
              onCompetitorSelect={handleCompetitorSelect}
            />

            {/* Selected Competitor Details */}
            {selectedCompetitor && (
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                  Selected Competitor Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                      Product Information
                    </h4>
                    <dl className="space-y-2 text-sm">
                      <div>
                        <dt className="text-gray-500 dark:text-gray-400">Title:</dt>
                        <dd className="text-gray-900 dark:text-white">{selectedCompetitor.productTitle}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500 dark:text-gray-400">Seller:</dt>
                        <dd className="text-gray-900 dark:text-white">{selectedCompetitor.seller || 'Unknown'}</dd>
                      </div>
                      <div>
                        <dt className="text-gray-500 dark:text-gray-400">Similarity:</dt>
                        <dd className="text-gray-900 dark:text-white">
                          {selectedCompetitor.similarity ? `${selectedCompetitor.similarity.toFixed(1)}%` : 'N/A'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2">
                      Pricing & Performance
                    </h4>
                    <dl className="space-y-2 text-sm">
                      <div>
                        <dt className="text-gray-500 dark:text-gray-400">Current Price:</dt>
                        <dd className="text-gray-900 dark:text-white">KSh{selectedCompetitor.price.toLocaleString()}</dd>
                      </div>
                      {selectedCompetitor.originalPrice && (
                        <div>
                          <dt className="text-gray-500 dark:text-gray-400">Original Price:</dt>
                          <dd className="text-gray-900 dark:text-white">KSh{selectedCompetitor.originalPrice.toLocaleString()}</dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-gray-500 dark:text-gray-400">Rating:</dt>
                        <dd className="text-gray-900 dark:text-white">
                          {selectedCompetitor.rating ? `${selectedCompetitor.rating.toFixed(1)}/5` : 'No rating'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-gray-500 dark:text-gray-400">Reviews:</dt>
                        <dd className="text-gray-900 dark:text-white">
                          {selectedCompetitor.reviewCount ? selectedCompetitor.reviewCount.toLocaleString() : 'No reviews'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                  <a
                    href={selectedCompetitor.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                  >
                    <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    View on Jumia
                  </a>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* AI Recommendations Step */
          <div className="space-y-8">
            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackToComparison}
                className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Comparison
              </button>
              
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {appliedRecommendations.length} recommendation{appliedRecommendations.length !== 1 ? 's' : ''} applied
              </div>
            </div>

            {/* Recommendation Panel */}
            <RecommendationPanel
              userProduct={currentUserProduct}
              competitors={competitors}
              onRecommendationApply={handleRecommendationApply}
              context={{
                userCostPrice: 200000, // This could come from user input
                targetMargin: 20
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}