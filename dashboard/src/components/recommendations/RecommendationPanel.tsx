'use client';

import React, { useState, useEffect } from 'react';
import { ProductData, CompetitorData, OptimizationRecommendation } from '@/types';
import { recommendationService } from '@/services/recommendationService';

// Icons
const LightBulbIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
);

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ExclamationIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

const TrendingUpIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);

const TagIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
  </svg>
);

const CurrencyDollarIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
  </svg>
);

interface RecommendationPanelProps {
  userProduct: ProductData;
  competitors: CompetitorData[];
  onRecommendationApply?: (recommendation: OptimizationRecommendation) => void;
  context?: {
    userCostPrice?: number;
    targetMargin?: number;
  };
}

interface RecommendationResult {
  recommendations: OptimizationRecommendation[];
  overallScore: number;
  keyInsights: string[];
  priorityActions: string[];
}

export function RecommendationPanel({ 
  userProduct, 
  competitors, 
  onRecommendationApply,
  context 
}: RecommendationPanelProps) {
  const [recommendations, setRecommendations] = useState<RecommendationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedRecommendations, setAppliedRecommendations] = useState<Set<string>>(new Set());
  const [selectedTab, setSelectedTab] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  useEffect(() => {
    generateRecommendations();
  }, [userProduct, competitors]);

  const generateRecommendations = async () => {
    if (competitors.length === 0) {
      setRecommendations({
        recommendations: [],
        overallScore: 50,
        keyInsights: ['No competitor data available for analysis'],
        priorityActions: ['Upload competitor screenshots to get recommendations']
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await recommendationService.generateRecommendations({
        userProduct,
        competitors,
        context
      });
      setRecommendations(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyRecommendation = (recommendation: OptimizationRecommendation) => {
    setAppliedRecommendations(prev => new Set([...prev, recommendation.id]));
    onRecommendationApply?.(recommendation);
  };

  const getRecommendationIcon = (type: OptimizationRecommendation['type']) => {
    switch (type) {
      case 'title':
        return <TagIcon className="h-5 w-5" />;
      case 'description':
        return <LightBulbIcon className="h-5 w-5" />;
      case 'pricing':
        return <CurrencyDollarIcon className="h-5 w-5" />;
      case 'keywords':
        return <TagIcon className="h-5 w-5" />;
      default:
        return <LightBulbIcon className="h-5 w-5" />;
    }
  };

  const getPriorityColor = (priority: OptimizationRecommendation['priority']) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/20';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20';
      case 'low':
        return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredRecommendations = recommendations?.recommendations.filter(rec => 
    selectedTab === 'all' || rec.priority === selectedTab
  ) || [];

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
          <span className="ml-3 text-gray-600 dark:text-gray-400">Generating AI recommendations...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8">
        <div className="text-center">
          <ExclamationIcon className="mx-auto h-12 w-12 text-red-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Failed to Generate Recommendations
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">{error}</p>
          <button
            onClick={generateRecommendations}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!recommendations) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header with Overall Score */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              🤖 AI Optimization Recommendations
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Based on analysis of {competitors.length} competitor{competitors.length !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="text-center">
            <div className={`text-3xl font-bold ${getScoreColor(recommendations.overallScore)}`}>
              {recommendations.overallScore}%
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Optimization Score
            </div>
          </div>
        </div>

        {/* Key Insights */}
        {recommendations.keyInsights.length > 0 && (
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Key Insights</h3>
            <ul className="space-y-1">
              {recommendations.keyInsights.map((insight, index) => (
                <li key={index} className="text-sm text-gray-600 dark:text-gray-400 flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  {insight}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Priority Actions */}
        {recommendations.priorityActions.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Priority Actions</h3>
            <div className="flex flex-wrap gap-2">
              {recommendations.priorityActions.map((action, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
                >
                  {action}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {[
              { key: 'all', label: 'All', count: recommendations.recommendations.length },
              { key: 'high', label: 'High Priority', count: recommendations.recommendations.filter(r => r.priority === 'high').length },
              { key: 'medium', label: 'Medium Priority', count: recommendations.recommendations.filter(r => r.priority === 'medium').length },
              { key: 'low', label: 'Low Priority', count: recommendations.recommendations.filter(r => r.priority === 'low').length }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedTab(tab.key as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  selectedTab === tab.key
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-300">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Recommendations List */}
        <div className="p-6">
          {filteredRecommendations.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircleIcon className="mx-auto h-12 w-12 text-green-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No {selectedTab !== 'all' ? `${selectedTab} priority ` : ''}recommendations
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                {selectedTab === 'all' 
                  ? 'Your product is well optimized!' 
                  : `No ${selectedTab} priority issues found.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRecommendations.map((recommendation) => (
                <div
                  key={recommendation.id}
                  className={`border rounded-lg p-4 transition-all ${
                    appliedRecommendations.has(recommendation.id)
                      ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <div className={`p-2 rounded-lg ${getPriorityColor(recommendation.priority)}`}>
                        {getRecommendationIcon(recommendation.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-2">
                          <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                            {recommendation.title}
                          </h4>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(recommendation.priority)}`}>
                            {recommendation.priority}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {recommendation.confidence}% confidence
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                          {recommendation.description}
                        </p>
                        
                        {/* Current vs Suggested */}
                        {recommendation.currentValue && recommendation.suggestedValue && (
                          <div className="space-y-2 mb-3">
                            <div>
                              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Current:</span>
                              <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 p-2 rounded mt-1">
                                {recommendation.currentValue}
                              </p>
                            </div>
                            <div>
                              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Suggested:</span>
                              <p className="text-sm text-gray-700 dark:text-gray-300 bg-blue-50 dark:bg-blue-900/20 p-2 rounded mt-1">
                                {recommendation.suggestedValue}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Impact Metrics */}
                        {recommendation.impact && (
                          <div className="flex items-center space-x-4 mb-3">
                            {recommendation.impact.visibility && (
                              <div className="flex items-center text-xs text-gray-600 dark:text-gray-400">
                                <TrendingUpIcon className="h-3 w-3 mr-1" />
                                Visibility: +{recommendation.impact.visibility}%
                              </div>
                            )}
                            {recommendation.impact.conversion && (
                              <div className="flex items-center text-xs text-gray-600 dark:text-gray-400">
                                <TrendingUpIcon className="h-3 w-3 mr-1" />
                                Conversion: {recommendation.impact.conversion > 0 ? '+' : ''}{recommendation.impact.conversion}%
                              </div>
                            )}
                            {recommendation.impact.profit && (
                              <div className="flex items-center text-xs text-gray-600 dark:text-gray-400">
                                <CurrencyDollarIcon className="h-3 w-3 mr-1" />
                                Profit: {recommendation.impact.profit > 0 ? '+' : ''}{recommendation.impact.profit}%
                              </div>
                            )}
                          </div>
                        )}

                        {/* Reasoning */}
                        <p className="text-xs text-gray-500 dark:text-gray-400 italic">
                          {recommendation.reasoning}
                        </p>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="ml-4">
                      {appliedRecommendations.has(recommendation.id) ? (
                        <div className="flex items-center text-green-600 dark:text-green-400">
                          <CheckCircleIcon className="h-5 w-5 mr-1" />
                          <span className="text-sm font-medium">Applied</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleApplyRecommendation(recommendation)}
                          className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}