'use client';

import React, { useState, useMemo } from 'react';
import { ProductData, CompetitorData } from '@/types';

// Icons for the table
const ChevronUpIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
  </svg>
);

const ChevronDownIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const StarIcon = ({ className, filled }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
  </svg>
);

const ExclamationTriangleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

interface CompetitorComparisonTableProps {
  userProduct: ProductData;
  competitors: CompetitorData[];
  onCompetitorSelect?: (competitor: CompetitorData) => void;
}

type SortField = 'name' | 'price' | 'originalPrice' | 'discount' | 'rating' | 'reviewCount';
type SortDirection = 'asc' | 'desc';

interface PriceDifference {
  absolute: number;
  percentage: number;
  isHigher: boolean;
}

export function CompetitorComparisonTable({ 
  userProduct, 
  competitors, 
  onCompetitorSelect 
}: CompetitorComparisonTableProps) {
  const [sortField, setSortField] = useState<SortField>('price');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [selectedCompetitor, setSelectedCompetitor] = useState<string | null>(null);

  // Calculate price differences
  const calculatePriceDifference = (competitorPrice: number): PriceDifference => {
    const absolute = competitorPrice - userProduct.price;
    const percentage = ((absolute / userProduct.price) * 100);
    return {
      absolute,
      percentage,
      isHigher: absolute > 0
    };
  };

  // Sort competitors
  const sortedCompetitors = useMemo(() => {
    return [...competitors].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortField) {
        case 'name':
          aValue = a.productTitle.toLowerCase();
          bValue = b.productTitle.toLowerCase();
          break;
        case 'price':
          aValue = a.price;
          bValue = b.price;
          break;
        case 'originalPrice':
          aValue = a.originalPrice || 0;
          bValue = b.originalPrice || 0;
          break;
        case 'discount':
          aValue = a.discount || 0;
          bValue = b.discount || 0;
          break;
        case 'rating':
          aValue = a.rating || 0;
          bValue = b.rating || 0;
          break;
        case 'reviewCount':
          aValue = a.reviewCount || 0;
          bValue = b.reviewCount || 0;
          break;
        default:
          aValue = a.price;
          bValue = b.price;
      }

      if (sortDirection === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
  }, [competitors, sortField, sortDirection]);

  // Handle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Handle competitor selection
  const handleCompetitorClick = (competitor: CompetitorData) => {
    setSelectedCompetitor(competitor.id);
    onCompetitorSelect?.(competitor);
  };

  // Render rating stars
  const renderRating = (rating?: number) => {
    if (!rating) return <span className="text-gray-400 text-sm">No rating</span>;
    
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIcon
            key={star}
            className={`h-4 w-4 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
            filled={star <= rating}
          />
        ))}
        <span className="text-sm text-gray-600 dark:text-gray-400 ml-1">
          {rating.toFixed(1)}
        </span>
      </div>
    );
  };

  // Render price with difference indicator
  const renderPriceComparison = (competitor: CompetitorData) => {
    const difference = calculatePriceDifference(competitor.price);
    
    return (
      <div className="space-y-1">
        <div className="font-medium text-gray-900 dark:text-white">
          KSh{competitor.price.toLocaleString()}
        </div>
        {competitor.originalPrice && (
          <div className="text-sm text-gray-500 line-through">
            KSh{competitor.originalPrice.toLocaleString()}
          </div>
        )}
        <div className={`text-xs font-medium ${
          difference.isHigher 
            ? 'text-red-600 dark:text-red-400' 
            : 'text-green-600 dark:text-green-400'
        }`}>
          {difference.isHigher ? '+' : ''}KSh{Math.abs(difference.absolute).toLocaleString()}
          {' '}({difference.isHigher ? '+' : ''}{difference.percentage.toFixed(1)}%)
        </div>
      </div>
    );
  };

  // Render availability badge
  const renderAvailability = (availability?: string) => {
    if (!availability) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
          <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
          Unknown
        </span>
      );
    }

    const getAvailabilityStyle = (status: string) => {
      switch (status.toLowerCase()) {
        case 'in_stock':
        case 'in stock':
        case 'available':
          return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
        case 'out_of_stock':
        case 'out of stock':
        case 'unavailable':
          return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
        case 'limited':
        case 'low stock':
          return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
        default:
          return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
      }
    };

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getAvailabilityStyle(availability)}`}>
        {availability.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  // Render sort header
  const renderSortHeader = (field: SortField, label: string) => (
    <th
      className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center space-x-1">
        <span>{label}</span>
        {sortField === field && (
          sortDirection === 'asc' 
            ? <ChevronUpIcon className="h-4 w-4" />
            : <ChevronDownIcon className="h-4 w-4" />
        )}
      </div>
    </th>
  );

  if (competitors.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 text-center">
        <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No Competitors to Compare
        </h3>
        <p className="text-gray-500 dark:text-gray-400">
          Upload competitor screenshots to see detailed comparisons here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Competitor Comparison
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Compare your product with {competitors.length} competitor{competitors.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Your Product: <span className="font-medium text-gray-900 dark:text-white">{userProduct.title}</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Product
              </th>
              {renderSortHeader('price', 'Price vs Yours')}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Discount
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Availability
              </th>
              {renderSortHeader('rating', 'Rating')}
              {renderSortHeader('reviewCount', 'Reviews')}
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {sortedCompetitors.map((competitor) => (
              <tr
                key={competitor.id}
                className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer ${
                  selectedCompetitor === competitor.id 
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500' 
                    : ''
                }`}
                onClick={() => handleCompetitorClick(competitor)}
              >
                {/* Product Info */}
                <td className="px-6 py-4">
                  <div className="flex items-start space-x-3">
                    {competitor.images && competitor.images.length > 0 ? (
                      <img
                        src={competitor.images[0]}
                        alt={competitor.productTitle}
                        className="h-12 w-12 object-cover rounded-md"
                      />
                    ) : (
                      <div className="h-12 w-12 bg-gray-200 dark:bg-gray-600 rounded-md flex items-center justify-center">
                        <span className="text-gray-400 text-xs">No Image</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {competitor.productTitle}
                      </p>
                      {competitor.seller && (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          by {competitor.seller}
                        </p>
                      )}
                      {competitor.similarity && (
                        <div className="mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            {competitor.similarity.toFixed(0)}% similar
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </td>

                {/* Price Comparison */}
                <td className="px-6 py-4">
                  {renderPriceComparison(competitor)}
                </td>

                {/* Discount */}
                <td className="px-6 py-4">
                  {competitor.discount ? (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      -{competitor.discount}%
                    </span>
                  ) : (
                    <span className="text-gray-400 text-sm">No discount</span>
                  )}
                </td>

                {/* Availability */}
                <td className="px-6 py-4">
                  {renderAvailability('in_stock')} {/* Default to in_stock since CompetitorData doesn't have availability */}
                </td>

                {/* Rating */}
                <td className="px-6 py-4">
                  {renderRating(competitor.rating)}
                </td>

                {/* Review Count */}
                <td className="px-6 py-4">
                  <span className="text-sm text-gray-900 dark:text-white">
                    {competitor.reviewCount ? competitor.reviewCount.toLocaleString() : 'No reviews'}
                  </span>
                </td>

                {/* Actions */}
                <td className="px-6 py-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(competitor.url, '_blank');
                    }}
                    className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                  >
                    View Product
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary Footer */}
      <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600">
        <div className="flex items-center justify-between text-sm">
          <div className="text-gray-600 dark:text-gray-400">
            Showing {competitors.length} competitor{competitors.length > 1 ? 's' : ''}
          </div>
          <div className="flex items-center space-x-4 text-gray-600 dark:text-gray-400">
            <span>
              Avg Price: KSh{Math.round(competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length).toLocaleString()}
            </span>
            <span>
              Price Range: KSh{Math.min(...competitors.map(c => c.price)).toLocaleString()} - KSh{Math.max(...competitors.map(c => c.price)).toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}