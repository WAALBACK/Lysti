'use client';

import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, formatPercentage } from '@/lib/utils';
import {
  RocketLaunchIcon,
  ScaleIcon,
  DocumentTextIcon,
  CloudArrowUpIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  ClockIcon,
  ChartBarIcon,
  UserGroupIcon,
  DocumentChartBarIcon,
  LightBulbIcon,
} from '@heroicons/react/24/outline';

export function DashboardOverview() {
  const { session } = useAppStore();

  // Mock data for demonstration
  const userName = 'John Doe';
  const lastLogin = new Date().toLocaleString();
  const optimizationScore = 72;
  const productsAnalyzed = 45;
  const competitorsTracked = 23;
  const reportsGenerated = 12;

  const quickActions = [
    {
      name: 'Start Optimization',
      description: 'Optimize your product listings',
      icon: RocketLaunchIcon,
      href: '/optimize',
      color: 'bg-gradient-to-r from-purple-600 to-blue-600',
    },
    {
      name: 'Compare Products',
      description: 'Analyze competitor data',
      icon: ScaleIcon,
      href: '/compare',
      color: 'bg-gradient-to-r from-blue-600 to-purple-600',
    },
    {
      name: 'Generate Report',
      description: 'Export analysis results',
      icon: DocumentTextIcon,
      href: '/report',
      color: 'bg-gradient-to-r from-purple-600 to-pink-600',
    },
    {
      name: 'Upload Data',
      description: 'Import competitor screenshots',
      icon: CloudArrowUpIcon,
      href: '/upload',
      color: 'bg-gradient-to-r from-pink-600 to-purple-600',
    },
  ];

  const recentActivities = [
    {
      action: 'You last ran optimization on',
      detail: 'iPhone 14 Pro Max',
      time: '2 hours ago',
    },
    {
      action: 'Reports generated this week',
      detail: '12 analysis reports',
      time: '3 days ago',
    },
    {
      action: 'Competitors updated yesterday',
      detail: '5 new competitor listings',
      time: '1 day ago',
    },
    {
      action: 'Last upload',
      detail: 'Samsung Galaxy S23 screenshots',
      time: '5 hours ago',
    },
  ];

  const performanceCards = [
    {
      name: 'Optimization Score',
      value: `${optimizationScore}%`,
      icon: ChartBarIcon,
      color: 'text-green-400',
    },
    {
      name: 'Products Analyzed',
      value: productsAnalyzed.toString(),
      icon: SparklesIcon,
      color: 'text-blue-400',
    },
    {
      name: 'Competitors Tracked',
      value: competitorsTracked.toString(),
      icon: UserGroupIcon,
      color: 'text-purple-400',
    },
    {
      name: 'Reports Generated',
      value: reportsGenerated.toString(),
      icon: DocumentChartBarIcon,
      color: 'text-orange-400',
    },
  ];

  const tips = [
    'Pro tip: Run weekly competitor benchmarking for best results',
    'New feature: AI-powered price optimization now available',
    'Account status: Your subscription is active until Dec 2024',
  ];

  return (
    <div className="space-y-6 md:space-y-8 w-full">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-4 md:p-6 text-white w-full">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold mb-2 truncate">
              Welcome back, {userName} 👋
            </h1>
            <p className="text-purple-100 flex items-center text-sm md:text-base">
              <ClockIcon className="h-4 w-4 mr-2 flex-shrink-0" />
              <span className="truncate">Last login: {lastLogin}</span>
            </p>
          </div>
          <div className="hidden md:block flex-shrink-0 ml-4">
            <div className="w-12 h-12 lg:w-16 lg:h-16 bg-white/20 rounded-full flex items-center justify-center">
              <SparklesIcon className="h-6 w-6 lg:h-8 lg:w-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="w-full">
        <h2 className="text-lg md:text-xl font-semibold text-foreground mb-4 md:mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 w-full">
          {quickActions.map((action) => (
            <a
              key={action.name}
              href={action.href}
              className="group bg-card border border-border rounded-xl p-4 md:p-6 hover:shadow-lg transition-all duration-200 hover:scale-105 w-full"
            >
              <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center mb-3 md:mb-4 group-hover:scale-110 transition-transform">
                <action.icon className="h-5 w-5 md:h-6 md:w-6 text-gray-700 dark:text-gray-300" strokeWidth={2} />
              </div>
              <h3 className="text-base md:text-lg font-semibold text-foreground mb-2">{action.name}</h3>
              <p className="text-muted-foreground text-sm">{action.description}</p>
            </a>
          ))}
        </div>
      </div>

      {/* Recent Activity Feed & Performance Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 md:gap-8 w-full">
        {/* Recent Activity Feed */}
        <div className="xl:col-span-2 w-full">
          <div className="bg-card border border-border rounded-xl p-4 md:p-6 w-full">
            <h3 className="text-base md:text-lg font-semibold text-foreground mb-4 md:mb-6">Recent Activity</h3>
            <div className="space-y-3 md:space-y-4">
              {recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start space-x-3 md:space-x-4 p-3 md:p-4 bg-muted/50 rounded-lg">
                  <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">
                      {activity.action} <span className="font-medium text-primary">{activity.detail}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Performance Overview Cards */}
        <div className="space-y-4 md:space-y-6 w-full">
          <div className="bg-card border border-border rounded-xl p-4 md:p-6 w-full">
            <h3 className="text-base md:text-lg font-semibold text-foreground mb-4 md:mb-6">Performance Overview</h3>
            <div className="space-y-3 md:space-y-4">
              {performanceCards.map((card) => (
                <div key={card.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                      <card.icon className={`h-4 w-4 md:h-5 md:w-5 ${card.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs md:text-sm text-muted-foreground truncate">{card.name}</p>
                      <p className="text-base md:text-lg font-semibold text-foreground">{card.value}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tips & Notifications Panel */}
          <div className="bg-card border border-border rounded-xl p-4 md:p-6 w-full">
            <h3 className="text-base md:text-lg font-semibold text-foreground mb-4 md:mb-6 flex items-center">
              <LightBulbIcon className="h-4 w-4 md:h-5 md:w-5 mr-2 text-yellow-500 flex-shrink-0" />
              <span className="truncate">Tips & Notifications</span>
            </h3>
            <div className="space-y-3">
              {tips.map((tip, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-muted/30 rounded-lg">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
                  <p className="text-sm text-muted-foreground">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}