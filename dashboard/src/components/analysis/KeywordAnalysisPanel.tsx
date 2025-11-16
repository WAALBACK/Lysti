import React from 'react';
import { KeywordGapAnalysis, KeywordSuggestion, KeywordAnalysis } from '../../services/keywordAnalysisService';

interface KeywordAnalysisPanelProps {
  analysis: KeywordGapAnalysis;
  isLoading?: boolean;
}

const KeywordAnalysisPanel: React.FC<KeywordAnalysisPanelProps> = ({ 
  analysis, 
  isLoading = false 
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPlacementIcon = (placement: string) => {
    switch (placement) {
      case 'title': return '📝';
      case 'description': return '📄';
      case 'both': return '📝📄';
      default: return '📄';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-xl font-semibold text-gray-800 mb-6">
        🔍 Keyword Optimization Analysis
      </h3>

      {/* Keyword Suggestions */}
      <div className="mb-8">
        <h4 className="text-lg font-medium text-gray-700 mb-4">
          💡 Priority Recommendations
        </h4>
        {analysis.suggestions.length > 0 ? (
          <div className="space-y-4">
            {analysis.suggestions.map((suggestion, index) => (
              <SuggestionCard key={index} suggestion={suggestion} />
            ))}
          </div>
        ) : (
          <p className="text-gray-500 italic">No keyword suggestions available.</p>
        )}
      </div>

      {/* Missing Keywords */}
      <div className="mb-8">
        <h4 className="text-lg font-medium text-gray-700 mb-4">
          ❌ Missing Keywords ({analysis.missingKeywords.length})
        </h4>
        {analysis.missingKeywords.length > 0 ? (
          <div className="grid gap-3">
            {analysis.missingKeywords.slice(0, 10).map((keyword, index) => (
              <KeywordCard key={index} keyword={keyword} />
            ))}
          </div>
        ) : (
          <p className="text-green-600">✅ Great! You're using most competitor keywords.</p>
        )}
      </div>

      {/* Underutilized Keywords */}
      {analysis.underutilizedKeywords.length > 0 && (
        <div className="mb-8">
          <h4 className="text-lg font-medium text-gray-700 mb-4">
            ⚠️ Underutilized Keywords ({analysis.underutilizedKeywords.length})
          </h4>
          <div className="grid gap-3">
            {analysis.underutilizedKeywords.map((keyword, index) => (
              <KeywordCard key={index} keyword={keyword} isUnderutilized />
            ))}
          </div>
        </div>
      )}

      {/* Competitor Advantages */}
      {analysis.competitorAdvantages.length > 0 && (
        <div>
          <h4 className="text-lg font-medium text-gray-700 mb-4">
            🏆 Competitor Keyword Advantages
          </h4>
          <div className="overflow-x-auto">
            <table className="min-w-full bg-gray-50 rounded-lg">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Keyword</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Competitors Using</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Avg Rating</th>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Avg Reviews</th>
                </tr>
              </thead>
              <tbody>
                {analysis.competitorAdvantages.slice(0, 5).map((advantage, index) => (
                  <tr key={index} className="border-b border-gray-100">
                    <td className="px-4 py-3 font-medium text-gray-800">{advantage.keyword}</td>
                    <td className="px-4 py-3 text-gray-600">{advantage.competitorCount}</td>
                    <td className="px-4 py-3 text-gray-600">
                      ⭐ {advantage.avgRating.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {Math.round(advantage.avgReviews).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};



// Suggestion Card Component
const SuggestionCard: React.FC<{ suggestion: KeywordSuggestion }> = ({ suggestion }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'border-red-200 bg-red-50';
      case 'medium': return 'border-yellow-200 bg-yellow-50';
      case 'low': return 'border-green-200 bg-green-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPlacementIcon = (placement: string) => {
    switch (placement) {
      case 'title': return '📝 Title';
      case 'description': return '📄 Description';
      case 'both': return '📝📄 Both';
      default: return '📄 Description';
    }
  };

  return (
    <div className={`border rounded-lg p-4 ${getPriorityColor(suggestion.priority)}`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-800">"{suggestion.keyword}"</span>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityBadgeColor(suggestion.priority)}`}>
            {suggestion.priority.toUpperCase()}
          </span>
        </div>
        <span className="text-sm text-gray-600 bg-white px-2 py-1 rounded">
          {getPlacementIcon(suggestion.placement)}
        </span>
      </div>
      
      <p className="text-sm text-gray-700 mb-2">{suggestion.reasoning}</p>
      
      <div className="text-sm">
        <div className="text-gray-600 mb-1">
          <strong>Expected Impact:</strong> {suggestion.expectedImpact}
        </div>
        <div className="text-gray-600">
          <strong>Example:</strong> {suggestion.competitorExample}
        </div>
      </div>
    </div>
  );
};

// Keyword Card Component
const KeywordCard: React.FC<{ 
  keyword: KeywordAnalysis; 
  isUnderutilized?: boolean;
}> = ({ keyword, isUnderutilized = false }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPlacementIcon = (placement: string) => {
    switch (placement) {
      case 'title': return '📝';
      case 'description': return '📄';
      case 'both': return '📝📄';
      default: return '📄';
    }
  };

  return (
    <div className={`border rounded-lg p-3 ${getPriorityColor(keyword.priority)}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-medium">"{keyword.keyword}"</span>
          <span className="text-xs px-2 py-1 bg-white rounded">
            {keyword.priority.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span>{getPlacementIcon(keyword.placement)}</span>
          <span>{keyword.competitorUsage.length} competitors</span>
        </div>
      </div>
      
      <p className="text-sm text-gray-700">{keyword.reasoning}</p>
      
      {isUnderutilized && (
        <div className="mt-2 text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded">
          💡 Move to title for better visibility
        </div>
      )}
    </div>
  );
};

export default KeywordAnalysisPanel;