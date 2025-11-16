'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  EyeIcon,
  StarIcon,
} from '@heroicons/react/24/outline';

export default function ComparePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('price');
  const [filterBy, setFilterBy] = useState('all');

  const competitors = [
    {
      id: 1,
      name: 'Samsung Galaxy S23 Ultra',
      price: 450000,
      yourPrice: 420000,
      priceDiff: -30000,
      rating: 4.6,
      reviews: 892,
      availability: 'In Stock',
      similarity: 85,
      image: '/api/placeholder/100/100',
    },
    {
      id: 2,
      name: 'iPhone 14 Pro Max',
      price: 120000,
      yourPrice: 96000,
      priceDiff: -24000,
      rating: 4.8,
      reviews: 1247,
      availability: 'In Stock',
      similarity: 78,
      image: '/api/placeholder/100/100',
    },
    {
      id: 3,
      name: 'Google Pixel 7 Pro',
      price: 112000,
      yourPrice: 155000,
      priceDiff: 43000,
      rating: 4.4,
      reviews: 567,
      availability: 'In Stock',
      similarity: 72,
      image: '/api/placeholder/100/100',
    },
    {
      id: 4,
      name: 'OnePlus 11',
      price: 320000,
      yourPrice: 420000,
      priceDiff: 100000,
      rating: 4.3,
      reviews: 423,
      availability: 'Out of Stock',
      similarity: 68,
      image: '/api/placeholder/100/100',
    },
    {
      id: 5,
      name: 'Xiaomi 13 Pro',
      price: 280000,
      yourPrice: 420000,
      priceDiff: 140000,
      rating: 4.2,
      reviews: 345,
      availability: 'In Stock',
      similarity: 65,
      image: '/api/placeholder/100/100',
    },
  ];

  const filteredCompetitors = competitors.filter(competitor =>
    competitor.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedCompetitors = [...filteredCompetitors].sort((a, b) => {
    switch (sortBy) {
      case 'price':
        return a.price - b.price;
      case 'rating':
        return b.rating - a.rating;
      case 'similarity':
        return b.similarity - a.similarity;
      default:
        return 0;
    }
  });

  const formatCurrency = (amount: number) => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'KES',
        minimumFractionDigits: 0,
      }).format(amount);
    } catch (error) {
      // Fallback formatting if currency is not supported
      return `KSh${amount.toLocaleString()}`;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Competitor Analysis</h1>
            <p className="text-muted-foreground">Compare your product with similar listings</p>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-2">
              <FunnelIcon className="h-4 w-4" />
              Export Data
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search competitors..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                aria-label="Sort products by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="price">Sort by Price</option>
                <option value="rating">Sort by Rating</option>
                <option value="similarity">Sort by Similarity</option>
              </select>
              <select
                aria-label="Filter products by availability"
                value={filterBy}
                onChange={(e) => setFilterBy(e.target.value)}
                className="px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Products</option>
                <option value="in-stock">In Stock</option>
                <option value="out-of-stock">Out of Stock</option>
              </select>
            </div>
          </div>
        </div>

        {/* Competitor Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Product</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Price vs Yours</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Rating</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Availability</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Similarity</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedCompetitors.map((competitor) => (
                  <tr key={competitor.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                          <span className="text-xs text-muted-foreground">IMG</span>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-foreground">{competitor.name}</h4>
                          <p className="text-xs text-muted-foreground">{formatCurrency(competitor.price)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        {competitor.priceDiff < 0 ? (
                          <ArrowDownIcon className="h-4 w-4 text-green-500" />
                        ) : (
                          <ArrowUpIcon className="h-4 w-4 text-red-500" />
                        )}
                        <span className={`text-sm font-medium ${competitor.priceDiff < 0 ? 'text-green-500' : 'text-red-500'
                          }`}>
                          {competitor.priceDiff < 0 ? 'Lower' : 'Higher'} by {formatCurrency(Math.abs(competitor.priceDiff))}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <StarIcon
                              key={i}
                              className={`h-4 w-4 ${i < Math.floor(competitor.rating)
                                ? 'text-yellow-400 fill-current'
                                : 'text-muted-foreground'
                                }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-foreground font-medium">{competitor.rating}</span>
                        <span className="text-xs text-muted-foreground">({competitor.reviews})</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${competitor.availability === 'In Stock'
                        ? 'bg-green-500/20 text-green-500'
                        : 'bg-red-500/20 text-red-500'
                        }`}>
                        {competitor.availability}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-muted rounded-full h-2">
                          <div
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${competitor.similarity}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-foreground font-medium">{competitor.similarity}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button className="px-3 py-1 bg-primary text-primary-foreground text-sm rounded-lg hover:bg-primary/90 transition-colors">
                        View Product
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Competitor Price</p>
                <p className="text-2xl font-bold text-foreground">
                  {formatCurrency(Math.round(competitors.reduce((sum, comp) => sum + comp.price, 0) / competitors.length))}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <span className="text-blue-500 font-bold">Kes</span>
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Your Price Position</p>
                <p className="text-2xl font-bold text-green-500">Competitive</p>
              </div>
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <ArrowDownIcon className="h-6 w-6 text-green-500" />
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Rating</p>
                <p className="text-2xl font-bold text-foreground">
                  {(competitors.reduce((sum, comp) => sum + comp.rating, 0) / competitors.length).toFixed(1)}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <StarIcon className="h-6 w-6 text-yellow-500" />
              </div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Products Tracked</p>
                <p className="text-2xl font-bold text-foreground">{competitors.length}</p>
              </div>
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <EyeIcon className="h-6 w-6 text-purple-500" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}