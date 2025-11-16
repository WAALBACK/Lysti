'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { aiContentClientService } from '@/services/aiContentClientService';

/**
 * AI Content Analytics Dashboard Component
 * Displays performance metrics, optimization recommendations, and content management tools
 */

interface ContentAnalytics {
  totalContent: number;
  averageQualityScore: number;
  topPerformingContent: any[];
  improvementOpportunities: string[];
  categoryPerformance: Record<string, number>;
  reuseStatistics: {
    totalReuses: number;
    averageReuseRate: number;
    mostReusedContent: any[];
  };
}

interface OptimizationRecommendation {
  priority: 'high' | 'medium' | 'low';
  recommendation: string;
  impact: string;
  action: string;
}

export default function AIContentAnalytics() {
  const [analytics, setAnalytics] = useState<ContentAnalytics | null>(null);
  const [recommendations, setRecommendations] = useState<OptimizationRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('overview');
  const [filters, setFilters] = useState({
    contentType: undefined as 'title' | 'description' | undefined,
    category: undefined as string | undefined,
    days: 30
  });

  useEffect(() => {
    loadAnalytics();
  }, [filters]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const [analyticsResult, recommendationsResult] = await Promise.all([
        aiContentClientService.getAnalytics(filters),
        aiContentClientService.getOptimizationRecommendations(filters)
      ]);

      if (analyticsResult.success && analyticsResult.analytics) {
        setAnalytics(analyticsResult.analytics);
      } else {
        setError(analyticsResult.error || 'Failed to load analytics');
      }

      if (recommendationsResult.success && recommendationsResult.recommendations) {
        setRecommendations(recommendationsResult.recommendations);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleOptimizeStorage = async () => {
    try {
      setOptimizing(true);
      const result = await aiContentClientService.optimizeStorage();

      if (result.success && result.result) {
        alert(`Storage optimized successfully!\n` +
              `Removed: ${result.result.removedContent} items\n` +
              `Optimized: ${result.result.optimizedContent} items\n` +
              `Storage saved: ${result.result.storageReduction.toFixed(1)} KB`);
        
        // Reload analytics after optimization
        await loadAnalytics();
      } else {
        alert(`Optimization failed: ${result.error}`);
      }
    } catch (err) {
      alert(`Optimization error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setOptimizing(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'default';
    }
  };

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading AI content analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="m-4">
        <AlertDescription>
          Error loading analytics: {error}
          <Button onClick={loadAnalytics} className="ml-2" size="sm">
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!analytics) {
    return (
      <Alert className="m-4">
        <AlertDescription>
          No analytics data available.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">AI Content Analytics</h1>
          <p className="text-gray-600">Monitor and optimize your AI-generated content performance</p>
        </div>
        <Button 
          onClick={handleOptimizeStorage} 
          disabled={optimizing}
          variant="outline"
        >
          {optimizing ? 'Optimizing...' : 'Optimize Storage'}
        </Button>
      </div>

      {/* Filter Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-center">
            <select 
              value={filters.contentType || ''} 
              onChange={(e) => setFilters({...filters, contentType: e.target.value as any || undefined})}
              className="border rounded px-3 py-2"
            >
              <option value="">All Content Types</option>
              <option value="title">Titles</option>
              <option value="description">Descriptions</option>
            </select>
            
            <input
              type="text"
              placeholder="Category (optional)"
              value={filters.category || ''}
              onChange={(e) => setFilters({...filters, category: e.target.value || undefined})}
              className="border rounded px-3 py-2"
            />
            
            <select 
              value={filters.days} 
              onChange={(e) => setFilters({...filters, days: parseInt(e.target.value)})}
              className="border rounded px-3 py-2"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
            
            <Button onClick={loadAnalytics} size="sm">
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="content">Top Content</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Content</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalContent}</div>
                <p className="text-xs text-gray-600">AI-generated items</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Average Quality</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getQualityColor(analytics.averageQualityScore)}`}>
                  {analytics.averageQualityScore.toFixed(1)}
                </div>
                <p className="text-xs text-gray-600">Quality score</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Reuses</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.reuseStatistics.totalReuses}</div>
                <p className="text-xs text-gray-600">Content reuses</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Reuse Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {(analytics.reuseStatistics.averageReuseRate * 100).toFixed(1)}%
                </div>
                <p className="text-xs text-gray-600">Average reuse rate</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Category Performance</CardTitle>
              <CardDescription>Quality scores by product category</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(analytics.categoryPerformance).map(([category, score]) => (
                  <div key={category} className="flex justify-between items-center">
                    <span className="font-medium">{category}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${score}%` }}
                        ></div>
                      </div>
                      <span className={`text-sm font-medium ${getQualityColor(score)}`}>
                        {score.toFixed(1)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Improvement Opportunities</CardTitle>
              <CardDescription>Areas identified for content optimization</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.improvementOpportunities.length > 0 ? (
                <div className="space-y-2">
                  {analytics.improvementOpportunities.map((opportunity, index) => (
                    <Alert key={index}>
                      <AlertDescription>{opportunity}</AlertDescription>
                    </Alert>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No specific improvement opportunities identified.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Most Reused Content</CardTitle>
              <CardDescription>Content with highest reuse rates</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.reuseStatistics.mostReusedContent.length > 0 ? (
                <div className="space-y-3">
                  {analytics.reuseStatistics.mostReusedContent.slice(0, 5).map((content, index) => (
                    <div key={content.id || index} className="border rounded p-3">
                      <div className="flex justify-between items-start mb-2">
                        <Badge variant="outline">{content.contentType}</Badge>
                        <span className="text-sm text-gray-600">
                          Reused {content.reuseMetrics?.timesReused || 0} times
                        </span>
                      </div>
                      <p className="text-sm font-medium mb-1">{content.content}</p>
                      <div className="flex gap-2 text-xs text-gray-600">
                        <span>Quality: {content.qualityMetrics?.score || 0}</span>
                        <span>Category: {content.categorization?.primaryCategory}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No reused content data available.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Optimization Recommendations</CardTitle>
              <CardDescription>AI-powered suggestions to improve content performance</CardDescription>
            </CardHeader>
            <CardContent>
              {recommendations.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.map((rec, index) => (
                    <div key={index} className="border rounded p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-medium">{rec.recommendation}</h4>
                        <Badge variant={getPriorityColor(rec.priority) as any}>
                          {rec.priority} priority
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{rec.impact}</p>
                      <p className="text-sm font-medium">Action: {rec.action}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No optimization recommendations available.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Content</CardTitle>
              <CardDescription>Highest quality AI-generated content</CardDescription>
            </CardHeader>
            <CardContent>
              {analytics.topPerformingContent.length > 0 ? (
                <div className="space-y-3">
                  {analytics.topPerformingContent.slice(0, 10).map((content, index) => (
                    <div key={content.id || index} className="border rounded p-3">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-2">
                          <Badge variant="outline">{content.contentType}</Badge>
                          <Badge variant="secondary">
                            Score: {content.qualityMetrics?.score || 0}
                          </Badge>
                        </div>
                        <span className="text-sm text-gray-600">
                          {content.categorization?.primaryCategory}
                        </span>
                      </div>
                      <p className="text-sm font-medium mb-2">{content.content}</p>
                      <div className="flex gap-4 text-xs text-gray-600">
                        <span>Selections: {content.qualityMetrics?.selectionCount || 0}</span>
                        <span>Applications: {content.qualityMetrics?.applicationCount || 0}</span>
                        <span>Reuses: {content.reuseMetrics?.timesReused || 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No top performing content data available.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}