'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectItem } from '@/components/ui/select';

/**
 * AI Recommendations Monitoring Dashboard
 * Comprehensive monitoring and analytics for the AI recommendations system
 */

interface AnalyticsData {
  timeframe: string;
  generatedAt: number;
  summary: {
    totalSessions: number;
    totalEvents: number;
    activeUsers: Set<string>;
    errorRate: number;
  };
  dropdownUsage: Record<string, number>;
  suggestionMetrics: Record<string, any>;
  performanceMetrics: Record<string, any>;
  errorCounts: Record<string, number>;
  userFeedback: Record<string, any>;
  apiPerformance: Record<string, any>;
}

interface FeedbackData {
  timeframe: string;
  generatedAt: number;
  summary: any;
  satisfactionRatings: Record<string, any>;
  recommendationRatings: Record<string, any>;
  detailedFeedback: Record<string, any>;
  fieldTypeBreakdown: Record<string, number>;
  recentFeedback: any[];
}

interface PerformanceAlert {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: number;
  data: any;
}

export default function AIRecommendationsMonitoringDashboard() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [feedbackData, setFeedbackData] = useState<FeedbackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTimeframe, setSelectedTimeframe] = useState('24h');
  const [selectedTab, setSelectedTab] = useState('overview');
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    loadMonitoringData();

    if (autoRefresh) {
      const interval = setInterval(loadMonitoringData, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [selectedTimeframe, autoRefresh]);

  const loadMonitoringData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [analyticsResponse, feedbackResponse] = await Promise.all([
        fetch(`/api/analytics/ai-recommendations?timeframe=${selectedTimeframe}`),
        fetch(`/api/feedback/ai-recommendations?timeframe=${selectedTimeframe}`)
      ]);

      if (analyticsResponse.ok) {
        const analytics = await analyticsResponse.json();
        setAnalyticsData(analytics);

        // Check for performance alerts
        checkPerformanceAlerts(analytics);
      } else {
        console.warn('Failed to load analytics data');
      }

      if (feedbackResponse.ok) {
        const feedback = await feedbackResponse.json();
        setFeedbackData(feedback);
      } else {
        console.warn('Failed to load feedback data');
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const checkPerformanceAlerts = (analytics: AnalyticsData) => {
    const newAlerts: PerformanceAlert[] = [];

    // Check API response times
    Object.entries(analytics.apiPerformance).forEach(([endpoint, data]: [string, any]) => {
      if (data.averageResponseTime > 2000) {
        newAlerts.push({
          id: `api_slow_${endpoint}_${Date.now()}`,
          type: 'slow_api_response',
          severity: data.averageResponseTime > 5000 ? 'high' : 'medium',
          message: `Slow API response for ${endpoint}: ${data.averageResponseTime.toFixed(0)}ms average`,
          timestamp: Date.now(),
          data: { endpoint, responseTime: data.averageResponseTime }
        });
      }

      if (data.successRate < 0.95) {
        newAlerts.push({
          id: `api_error_${endpoint}_${Date.now()}`,
          type: 'high_error_rate',
          severity: data.successRate < 0.9 ? 'high' : 'medium',
          message: `High error rate for ${endpoint}: ${((1 - data.successRate) * 100).toFixed(1)}%`,
          timestamp: Date.now(),
          data: { endpoint, successRate: data.successRate }
        });
      }
    });

    // Check performance metrics
    Object.entries(analytics.performanceMetrics).forEach(([metric, data]: [string, any]) => {
      if (metric.includes('response_time') && data.average > 1000) {
        newAlerts.push({
          id: `perf_slow_${metric}_${Date.now()}`,
          type: 'slow_performance',
          severity: data.average > 3000 ? 'high' : 'medium',
          message: `Slow ${metric}: ${data.average.toFixed(0)}ms average`,
          timestamp: Date.now(),
          data: { metric, average: data.average }
        });
      }
    });

    // Check error rates
    const totalErrors = Object.values(analytics.errorCounts).reduce((sum: number, count) => sum + (count as number), 0);
    const totalEvents = analytics.summary.totalEvents;

    if (totalEvents > 0) {
      const errorRate = totalErrors / totalEvents;
      if (errorRate > 0.05) {
        newAlerts.push({
          id: `error_rate_${Date.now()}`,
          type: 'high_error_rate',
          severity: errorRate > 0.1 ? 'high' : 'medium',
          message: `High error rate: ${(errorRate * 100).toFixed(1)}%`,
          timestamp: Date.now(),
          data: { errorRate, totalErrors, totalEvents }
        });
      }
    }

    setAlerts(newAlerts);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'default';
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatDuration = (ms: number) => {
    if (ms >= 1000) return (ms / 1000).toFixed(1) + 's';
    return Math.round(ms) + 'ms';
  };

  if (loading && !analyticsData) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading monitoring data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert className="m-4">
        <AlertDescription>
          Error loading monitoring data: {error}
          <Button onClick={loadMonitoringData} className="ml-2" size="sm">
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">AI Recommendations Monitoring</h1>
          <p className="text-gray-600">Real-time monitoring and analytics for the AI recommendations system</p>
        </div>
        <div className="flex gap-2 items-center">
          <Select
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
            className="w-32"
          >
            <SelectItem value="1h">Last Hour</SelectItem>
            <SelectItem value="24h">Last 24h</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
          </Select>
          <Button
            onClick={() => setAutoRefresh(!autoRefresh)}
            variant={autoRefresh ? "default" : "secondary"}
            size="sm"
          >
            {autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
          </Button>
          <Button onClick={loadMonitoringData} size="sm">
            Refresh
          </Button>
        </div>
      </div>

      {/* Alerts Section */}
      {alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Performance Alerts
              <Badge variant="destructive">{alerts.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {alerts.map((alert) => (
                <Alert key={alert.id} className="border-l-4 border-l-red-500">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={getSeverityColor(alert.severity) as any}>
                          {alert.severity}
                        </Badge>
                        <span className="text-sm font-medium">{alert.type}</span>
                      </div>
                      <AlertDescription>{alert.message}</AlertDescription>
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="usage">Usage Analytics</TabsTrigger>
          <TabsTrigger value="feedback">User Feedback</TabsTrigger>
          <TabsTrigger value="errors">Error Monitoring</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {analyticsData && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(analyticsData.summary.totalSessions)}</div>
                    <p className="text-xs text-gray-600">Current timeframe</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Events</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(analyticsData.summary.totalEvents)}</div>
                    <p className="text-xs text-gray-600">User interactions</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${analyticsData.summary.errorRate > 0.05 ? 'text-red-600' : 'text-green-600'}`}>
                      {(analyticsData.summary.errorRate * 100).toFixed(1)}%
                    </div>
                    <p className="text-xs text-gray-600">System reliability</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatNumber(analyticsData.summary.activeUsers.size)}</div>
                    <p className="text-xs text-gray-600">Unique users</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Dropdown Usage</CardTitle>
                    <CardDescription>Most used recommendation types</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Object.entries(analyticsData.dropdownUsage)
                        .sort(([, a], [, b]) => (b as number) - (a as number))
                        .slice(0, 5)
                        .map(([type, count]) => (
                          <div key={type} className="flex justify-between items-center">
                            <span className="font-medium">{type.replace('dropdown_', '').replace('_', ' ')}</span>
                            <Badge variant="outline">{count}</Badge>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Suggestion Metrics</CardTitle>
                    <CardDescription>Recommendation performance by type</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {Object.entries(analyticsData.suggestionMetrics).map(([type, data]: [string, any]) => (
                        <div key={type} className="flex justify-between items-center">
                          <span className="font-medium">{type.replace('suggestion_', '')}</span>
                          <div className="text-right">
                            <div className="text-sm font-medium">{data.count} suggestions</div>
                            <div className="text-xs text-gray-600">
                              Avg confidence: {data.averageConfidence?.toFixed(1) || 'N/A'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          {analyticsData && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>API Performance</CardTitle>
                  <CardDescription>Response times and success rates for API endpoints</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(analyticsData.apiPerformance).map(([endpoint, data]: [string, any]) => (
                      <div key={endpoint} className="border rounded p-3">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium">{endpoint}</span>
                          <div className="text-right">
                            <Badge variant={data.successRate >= 0.95 ? "default" : "destructive"}>
                              {(data.successRate * 100).toFixed(1)}% success
                            </Badge>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-gray-600">Avg Response</div>
                            <div className="font-medium">{formatDuration(data.averageResponseTime)}</div>
                          </div>
                          <div>
                            <div className="text-gray-600">Min Response</div>
                            <div className="font-medium">{formatDuration(data.minResponseTime)}</div>
                          </div>
                          <div>
                            <div className="text-gray-600">Max Response</div>
                            <div className="font-medium">{formatDuration(data.maxResponseTime)}</div>
                          </div>
                          <div>
                            <div className="text-gray-600">Total Calls</div>
                            <div className="font-medium">{data.totalCalls}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>System Performance Metrics</CardTitle>
                  <CardDescription>Internal system performance indicators</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(analyticsData.performanceMetrics).map(([metric, data]: [string, any]) => (
                      <div key={metric} className="border rounded p-3">
                        <div className="font-medium mb-2">{metric.replace(/_/g, ' ')}</div>
                        <div className="grid grid-cols-3 gap-2 text-sm">
                          <div>
                            <div className="text-gray-600">Average</div>
                            <div className="font-medium">
                              {metric.includes('time') ? formatDuration(data.average) : data.average.toFixed(1)}
                            </div>
                          </div>
                          <div>
                            <div className="text-gray-600">Min</div>
                            <div className="font-medium">
                              {metric.includes('time') ? formatDuration(data.min) : data.min}
                            </div>
                          </div>
                          <div>
                            <div className="text-gray-600">Max</div>
                            <div className="font-medium">
                              {metric.includes('time') ? formatDuration(data.max) : data.max}
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-gray-600">
                          {data.count} measurements
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="usage" className="space-y-4">
          {analyticsData && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Feature Usage Analytics</CardTitle>
                  <CardDescription>How users interact with different recommendation features</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(analyticsData.dropdownUsage).map(([feature, usage]) => {
                      const featureName = feature.replace('dropdown_', '').replace('_', ' ');
                      const successMetric = analyticsData.suggestionMetrics[`success_${feature.split('_')[1]}`];

                      return (
                        <div key={feature} className="border rounded p-4">
                          <div className="flex justify-between items-start mb-3">
                            <h4 className="font-medium capitalize">{featureName}</h4>
                            <Badge variant="outline">{usage} uses</Badge>
                          </div>

                          {successMetric && (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <div className="text-gray-600">Success Rate</div>
                                <div className="font-medium">
                                  {((successMetric.count / (usage as number)) * 100).toFixed(1)}%
                                </div>
                              </div>
                              <div>
                                <div className="text-gray-600">Avg Confidence</div>
                                <div className="font-medium">
                                  {successMetric.averageConfidence?.toFixed(1) || 'N/A'}
                                </div>
                              </div>
                              <div>
                                <div className="text-gray-600">Applications</div>
                                <div className="font-medium">{successMetric.count}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          {feedbackData && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Total Feedback</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{feedbackData.summary.totalFeedback || 0}</div>
                    <p className="text-xs text-gray-600">User responses</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Satisfaction</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {feedbackData.summary.averageSatisfaction?.toFixed(1) || 'N/A'}
                    </div>
                    <p className="text-xs text-gray-600">Average rating (1-5)</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {feedbackData.summary.satisfactionRatings > 0
                        ? ((feedbackData.summary.explicitFeedback / feedbackData.summary.totalFeedback) * 100).toFixed(1)
                        : '0'
                      }%
                    </div>
                    <p className="text-xs text-gray-600">Explicit feedback rate</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Recommendation Ratings by Field Type</CardTitle>
                  <CardDescription>User satisfaction with different recommendation types</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(feedbackData.recommendationRatings).map(([fieldType, data]: [string, any]) => (
                      <div key={fieldType} className="border rounded p-3">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium capitalize">{fieldType.replace('_', ' ')}</span>
                          <Badge variant="outline">
                            {data.averageRating?.toFixed(1) || 'N/A'} avg
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <div className="text-gray-600">Total Ratings</div>
                            <div className="font-medium">{data.totalRatings}</div>
                          </div>
                          <div>
                            <div className="text-gray-600">Positive</div>
                            <div className="font-medium text-green-600">{data.positiveRatings}</div>
                          </div>
                          <div>
                            <div className="text-gray-600">Negative</div>
                            <div className="font-medium text-red-600">{data.negativeRatings}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Detailed Feedback Analysis</CardTitle>
                  <CardDescription>Common issues and improvement areas</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Object.entries(feedbackData.detailedFeedback).map(([fieldType, data]: [string, any]) => (
                      <div key={fieldType} className="border rounded p-3">
                        <div className="font-medium mb-2 capitalize">{fieldType.replace('_', ' ')}</div>
                        <div className="text-sm text-gray-600 mb-2">
                          {data.totalFeedback} detailed feedback items
                        </div>
                        <div className="space-y-1">
                          {data.commonIssues?.slice(0, 3).map((issue: any, index: number) => (
                            <div key={index} className="flex justify-between items-center text-sm">
                              <span>{issue.reason.replace('_', ' ')}</span>
                              <Badge variant="secondary">{issue.count}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="errors" className="space-y-4">
          {analyticsData && (
            <Card>
              <CardHeader>
                <CardTitle>Error Analysis</CardTitle>
                <CardDescription>System errors and failure patterns</CardDescription>
              </CardHeader>
              <CardContent>
                {Object.keys(analyticsData.errorCounts).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(analyticsData.errorCounts)
                      .sort(([, a], [, b]) => (b as number) - (a as number))
                      .map(([errorType, count]) => (
                        <div key={errorType} className="flex justify-between items-center p-3 border rounded">
                          <div>
                            <div className="font-medium">{errorType.replace(/_/g, ' ')}</div>
                            <div className="text-sm text-gray-600">Error type</div>
                          </div>
                          <Badge variant="destructive">{count} occurrences</Badge>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-600">
                    No errors recorded in the selected timeframe
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}