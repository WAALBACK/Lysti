'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  ChartBarIcon,
  FolderIcon,
  LightBulbIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  TrophyIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';

export default function OptimizePage() {
  const [activeSection, setActiveSection] = useState('optiscore');

  const sections = [
    { id: 'optiscore', name: 'OptiScore', icon: ChartBarIcon },
    { id: 'categories', name: 'Categories', icon: FolderIcon },
    { id: 'insights', name: 'Key Insights', icon: LightBulbIcon },
    { id: 'actions', name: 'Priority Actions', icon: ExclamationTriangleIcon },
    { id: 'recommendations', name: 'Recommendations', icon: CheckCircleIcon },
    { id: 'strengths', name: 'Strengths', icon: TrophyIcon },
    { id: 'benchmark', name: 'Competitor Benchmark', icon: ArrowPathIcon },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'optiscore':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="relative inline-block">
                <svg className="w-32 h-32" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="#374151"
                    strokeWidth="8"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="url(#gradient)"
                    strokeWidth="8"
                    strokeDasharray={`${72 * 3.14} ${100 * 3.14}`}
                    strokeDashoffset="0"
                    transform="rotate(-90 60 60)"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#8B5CF6" />
                      <stop offset="100%" stopColor="#3B82F6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold text-foreground">72%</span>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-foreground mt-4">
                Your listing is performing above average vs competitors (65% avg)
              </h3>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <h4 className="text-lg font-semibold text-foreground mb-4">Performance Meter</h4>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Title Optimization</span>
                    <span className="text-foreground font-medium">85%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full" style={{ width: '85%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Description Quality</span>
                    <span className="text-foreground font-medium">68%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full" style={{ width: '68%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Pricing Strategy</span>
                    <span className="text-foreground font-medium">45%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-orange-500 h-2 rounded-full" style={{ width: '45%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'categories':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-foreground">Category Performance</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-medium text-foreground">Title</h4>
                  <span className="text-green-500 font-semibold">85%</span>
                </div>
                <p className="text-muted-foreground text-sm mb-4">Well-optimized with good keyword coverage</p>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '85%' }}></div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-medium text-foreground">Description</h4>
                  <span className="text-yellow-500 font-semibold">68%</span>
                </div>
                <p className="text-muted-foreground text-sm mb-4">Could use more detailed specifications</p>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-yellow-500 h-2 rounded-full" style={{ width: '68%' }}></div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-medium text-foreground">Pricing</h4>
                  <span className="text-red-500 font-semibold">45%</span>
                </div>
                <p className="text-muted-foreground text-sm mb-4">Price is 15% above market average</p>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: '45%' }}></div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-medium text-foreground">Keywords</h4>
                  <span className="text-green-500 font-semibold">72%</span>
                </div>
                <p className="text-muted-foreground text-sm mb-4">Good keyword density and relevance</p>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '72%' }}></div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'insights':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-foreground">Key Insights</h3>
            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <LightBulbIcon className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Performance vs Competitors</h4>
                    <p className="text-muted-foreground">Your listing ranks in the top 25% for search visibility but could improve conversion rates.</p>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <ChartBarIcon className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Price Sensitivity</h4>
                    <p className="text-muted-foreground">Customers in this category are price-sensitive. Consider competitive pricing strategy.</p>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <TrophyIcon className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Seasonal Trends</h4>
                    <p className="text-muted-foreground">Demand peaks during holiday seasons. Stock up and optimize for seasonal keywords.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'actions':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-foreground">Priority Actions</h3>
            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <ExclamationTriangleIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="text-lg font-medium text-foreground mb-1">High Priority</h4>
                      <p className="text-muted-foreground">Add '5G' to Product Title</p>
                      <p className="text-sm text-green-500 mt-1">95% confidence</p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                      Apply
                    </button>
                    <button className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors">
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center flex-shrink-0">
                      <ExclamationTriangleIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="text-lg font-medium text-foreground mb-1">Medium Priority</h4>
                      <p className="text-muted-foreground">Improve product description with specifications</p>
                      <p className="text-sm text-blue-500 mt-1">78% confidence</p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                      Apply
                    </button>
                    <button className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors">
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'recommendations':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-foreground">AI Recommendations</h3>
            <div className="space-y-4">
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Optimize Product Title</h4>
                    <p className="text-muted-foreground">Add key specifications and benefits to improve search ranking</p>
                  </div>
                  <span className="px-3 py-1 bg-green-500/20 text-green-500 rounded-full text-sm">Easy</span>
                </div>
                <div className="flex space-x-2">
                  <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                    Apply Changes
                  </button>
                  <span className="text-sm text-muted-foreground self-center">Success rate: 92%</span>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Adjust Pricing Strategy</h4>
                    <p className="text-muted-foreground">Consider reducing price by 5-10% to match competitor pricing</p>
                  </div>
                  <span className="px-3 py-1 bg-yellow-500/20 text-yellow-500 rounded-full text-sm">Medium</span>
                </div>
                <div className="flex space-x-2">
                  <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                    Review Pricing
                  </button>
                  <span className="text-sm text-muted-foreground self-center">Success rate: 85%</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'strengths':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-foreground">Current Strengths</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircleIcon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Well-optimized product title</h4>
                    <p className="text-muted-foreground">Your title has good keyword coverage and is SEO-friendly</p>
                    <div className="mt-2">
                      <span className="text-sm text-green-500">Performance: 88%</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircleIcon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Strong customer ratings</h4>
                    <p className="text-muted-foreground">4.2/5 with 150 reviews - above category average</p>
                    <div className="mt-2">
                      <span className="text-sm text-green-500">Performance: 92%</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircleIcon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Product availability</h4>
                    <p className="text-muted-foreground">Item is in stock and ready for immediate shipping</p>
                    <div className="mt-2">
                      <span className="text-sm text-green-500">Performance: 100%</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircleIcon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-medium text-foreground mb-2">Competitive positioning</h4>
                    <p className="text-muted-foreground">Above average performance in title optimization</p>
                    <div className="mt-2">
                      <span className="text-sm text-green-500">Performance: 78%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'benchmark':
        return (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-foreground">Competitor Benchmark</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-card border border-border rounded-xl p-6">
                <h4 className="text-lg font-medium text-foreground mb-4">Market Overview</h4>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Average Score</span>
                    <span className="text-foreground font-semibold">65%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Top Performer</span>
                    <span className="text-foreground font-semibold">82%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Your Score</span>
                    <span className="text-primary font-semibold">72%</span>
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-6">
                <h4 className="text-lg font-medium text-foreground mb-4">Top Competitor</h4>
                <div className="space-y-2">
                  <p className="text-foreground font-medium">Samsung Galaxy S23 Ultra</p>
                  <p className="text-muted-foreground text-sm">Premium Android smartphone with advanced camera features</p>
                  <div className="flex justify-between mt-4">
                    <span className="text-muted-foreground">Price</span>
                    <span className="text-foreground font-semibold">KSh450,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rating</span>
                    <span className="text-foreground font-semibold">4.6/5 (892 reviews)</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <h4 className="text-lg font-medium text-foreground mb-4">Performance Comparison</h4>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Title Optimization</span>
                    <span className="text-foreground">You: 85% | Avg: 72%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-primary h-2 rounded-full" style={{ width: '85%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Description Quality</span>
                    <span className="text-foreground">You: 68% | Avg: 65%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-yellow-500 h-2 rounded-full" style={{ width: '68%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Customer Reviews</span>
                    <span className="text-foreground">You: 4.2 | Avg: 3.8</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '84%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Horizontal Navigation */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex flex-wrap gap-4">
            {sections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                  activeSection === section.id
                    ? 'bg-primary text-primary-foreground shadow-lg'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                }`}
              >
                <section.icon className="h-5 w-5" />
                <span className="font-medium">{section.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Content */}
        <div className="bg-card border border-border rounded-xl p-6">
          {renderContent()}
        </div>
      </div>
    </DashboardLayout>
  );
}