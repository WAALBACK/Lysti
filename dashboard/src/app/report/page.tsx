'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  DocumentTextIcon,
  TableCellsIcon,
  DocumentIcon,
  CalendarIcon,
  EyeIcon,
  TrashIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';

export default function ReportPage() {
  const [selectedTemplate, setSelectedTemplate] = useState('standard');
  const [reportTitle, setReportTitle] = useState('Monthly Performance Report');
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeBranding, setIncludeBranding] = useState(true);

  const exportOptions = [
    {
      id: 'pdf',
      name: 'PDF Report',
      description: 'Professional formatted report with charts and branding',
      icon: DocumentTextIcon,
      color: 'bg-red-500',
    },
    {
      id: 'excel',
      name: 'Excel Spreadsheet',
      description: 'Structured data tables for further analysis',
      icon: TableCellsIcon,
      color: 'bg-green-500',
    },
    {
      id: 'save',
      name: 'Save Analysis',
      description: 'Save analysis for future reference and tracking',
      icon: DocumentIcon,
      color: 'bg-blue-500',
    },
  ];

  const savedAnalyses = [
    {
      id: 1,
      name: 'Q4 Performance Analysis',
      date: '2024-12-15',
      type: 'Performance Report',
      size: '2.4 MB',
    },
    {
      id: 2,
      name: 'Competitor Benchmark - Nov 2024',
      date: '2024-11-30',
      type: 'Competitor Analysis',
      size: '1.8 MB',
    },
    {
      id: 3,
      name: 'Price Optimization Study',
      date: '2024-11-20',
      type: 'Pricing Report',
      size: '3.1 MB',
    },
    {
      id: 4,
      name: 'SEO Analysis - October',
      date: '2024-10-31',
      type: 'SEO Report',
      size: '2.7 MB',
    },
  ];

  const handleExport = (format: string) => {
    // Mock export functionality
    alert(`Exporting report as ${format.toUpperCase()}...`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reports & Export</h1>
          <p className="text-muted-foreground">Generate and export comprehensive analysis reports</p>
        </div>

        {/* Export Format Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {exportOptions.map((option) => (
            <div
              key={option.id}
              className="bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
              onClick={() => handleExport(option.id)}
            >
              <div className={`w-12 h-12 ${option.color} rounded-lg flex items-center justify-center mb-4`}>
                <option.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{option.name}</h3>
              <p className="text-muted-foreground text-sm">{option.description}</p>
              <div className="mt-4">
                <button className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                  Export {option.name}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Export Settings Panel */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-lg font-semibold text-foreground mb-6">Export Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Report Template
              </label>
              <select
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="standard">Standard Report</option>
                <option value="detailed">Detailed Analysis</option>
                <option value="executive">Executive Summary</option>
                <option value="minimal">Minimal Report</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Report Title
              </label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter report title"
              />
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-sm font-medium text-foreground mb-4">Additional Options</h4>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={includeCharts}
                  onChange={(e) => setIncludeCharts(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                <span className="ml-2 text-sm text-muted-foreground">Include Charts & Graphs</span>
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={includeBranding}
                  onChange={(e) => setIncludeBranding(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary"
                />
                <span className="ml-2 text-sm text-muted-foreground">Include Branding</span>
              </label>
            </div>
          </div>
        </div>

        {/* Report Preview */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-lg font-semibold text-foreground mb-6">Report Preview</h3>
          <div className="bg-muted/30 rounded-lg p-6 border-2 border-dashed border-border">
            <div className="text-center">
              <DocumentTextIcon className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h4 className="text-lg font-medium text-foreground mb-2">Report Preview</h4>
              <p className="text-muted-foreground text-sm mb-4">
                Preview of your {selectedTemplate} report with {includeCharts ? 'charts and' : ''} {includeBranding ? 'branding' : ''} included
              </p>
              <div className="bg-background rounded-lg p-4 max-w-md mx-auto">
                <h5 className="font-medium text-foreground mb-2">{reportTitle}</h5>
                <p className="text-sm text-muted-foreground">Generated on {new Date().toLocaleDateString()}</p>
                <div className="mt-4 space-y-2">
                  <div className="h-2 bg-primary/20 rounded"></div>
                  <div className="h-2 bg-primary/40 rounded w-3/4"></div>
                  <div className="h-2 bg-primary/60 rounded w-1/2"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Saved Analyses List */}
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-lg font-semibold text-foreground mb-6">Saved Analyses</h3>
          <div className="space-y-4">
            {savedAnalyses.map((analysis) => (
              <div key={analysis.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                    <DocumentIcon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-foreground">{analysis.name}</h4>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <span className="flex items-center">
                        <CalendarIcon className="h-3 w-3 mr-1" />
                        {analysis.date}
                      </span>
                      <span>{analysis.type}</span>
                      <span>{analysis.size}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors">
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  <button className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors">
                    <ArrowDownTrayIcon className="h-4 w-4" />
                  </button>
                  <button className="p-2 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition-colors">
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}