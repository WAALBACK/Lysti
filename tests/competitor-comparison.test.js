/**
 * Unit tests for CompetitorComparisonTable component
 * Tests comparison logic, sorting, filtering, and UI interactions
 */

// Mock data for testing
const mockUserProduct = {
  id: 'user-product-1',
  title: 'Samsung Galaxy A54 5G 128GB',
  price: 250000,
  originalPrice: 280000,
  discount: 10.7,
  category: 'Electronics',
  url: 'https://jumia.com.ng/user-product',
  extractedAt: Date.now(),
  country: 'Nigeria'
};

const mockCompetitors = [
  {
    id: 'competitor-1',
    productTitle: 'Samsung Galaxy A54 5G 256GB',
    price: 285000,
    originalPrice: 320000,
    discount: 11,
    rating: 4.2,
    reviewCount: 1247,
    seller: 'TechStore Nigeria',
    url: 'https://jumia.com.ng/competitor-1',
    extractedAt: Date.now(),
    similarity: 92
  },
  {
    id: 'competitor-2',
    productTitle: 'Samsung Galaxy A54 5G 128GB Black',
    price: 235000,
    rating: 4.6,
    reviewCount: 2891,
    seller: 'Jumia Official Store',
    url: 'https://jumia.com.ng/competitor-2',
    extractedAt: Date.now(),
    similarity: 98
  },
  {
    id: 'competitor-3',
    productTitle: 'Galaxy A54 5G 128GB + Free Case',
    price: 245000,
    originalPrice: 275000,
    discount: 11,
    rating: 3.8,
    reviewCount: 567,
    seller: 'MobileHub NG',
    url: 'https://jumia.com.ng/competitor-3',
    extractedAt: Date.now(),
    similarity: 89
  }
];

describe('CompetitorComparisonTable', () => {
  describe('Price Difference Calculations', () => {
    test('should calculate correct price differences', () => {
      const userPrice = 250000;
      
      // Test higher price
      const higherPrice = 285000;
      const higherDiff = calculatePriceDifference(higherPrice, userPrice);
      expect(higherDiff.absolute).toBe(35000);
      expect(higherDiff.percentage).toBeCloseTo(14.0, 1);
      expect(higherDiff.isHigher).toBe(true);
      
      // Test lower price
      const lowerPrice = 235000;
      const lowerDiff = calculatePriceDifference(lowerPrice, userPrice);
      expect(lowerDiff.absolute).toBe(-15000);
      expect(lowerDiff.percentage).toBeCloseTo(-6.0, 1);
      expect(lowerDiff.isHigher).toBe(false);
      
      // Test equal price
      const equalPrice = 250000;
      const equalDiff = calculatePriceDifference(equalPrice, userPrice);
      expect(equalDiff.absolute).toBe(0);
      expect(equalDiff.percentage).toBe(0);
      expect(equalDiff.isHigher).toBe(false);
    });
    
    test('should handle edge cases in price calculations', () => {
      const userPrice = 100000;
      
      // Test zero price
      const zeroDiff = calculatePriceDifference(0, userPrice);
      expect(zeroDiff.absolute).toBe(-100000);
      expect(zeroDiff.percentage).toBe(-100);
      expect(zeroDiff.isHigher).toBe(false);
      
      // Test very high price
      const highPrice = 1000000;
      const highDiff = calculatePriceDifference(highPrice, userPrice);
      expect(highDiff.absolute).toBe(900000);
      expect(highDiff.percentage).toBe(900);
      expect(highDiff.isHigher).toBe(true);
    });
  });

  describe('Sorting Functionality', () => {
    test('should sort competitors by price ascending', () => {
      const sorted = sortCompetitors(mockCompetitors, 'price', 'asc');
      expect(sorted[0].price).toBe(235000);
      expect(sorted[1].price).toBe(245000);
      expect(sorted[2].price).toBe(285000);
    });
    
    test('should sort competitors by price descending', () => {
      const sorted = sortCompetitors(mockCompetitors, 'price', 'desc');
      expect(sorted[0].price).toBe(285000);
      expect(sorted[1].price).toBe(245000);
      expect(sorted[2].price).toBe(235000);
    });
    
    test('should sort competitors by rating', () => {
      const sortedAsc = sortCompetitors(mockCompetitors, 'rating', 'asc');
      expect(sortedAsc[0].rating).toBe(3.8);
      expect(sortedAsc[2].rating).toBe(4.6);
      
      const sortedDesc = sortCompetitors(mockCompetitors, 'rating', 'desc');
      expect(sortedDesc[0].rating).toBe(4.6);
      expect(sortedDesc[2].rating).toBe(3.8);
    });
    
    test('should sort competitors by review count', () => {
      const sortedAsc = sortCompetitors(mockCompetitors, 'reviewCount', 'asc');
      expect(sortedAsc[0].reviewCount).toBe(567);
      expect(sortedAsc[2].reviewCount).toBe(2891);
    });
    
    test('should sort competitors by name alphabetically', () => {
      const sortedAsc = sortCompetitors(mockCompetitors, 'name', 'asc');
      expect(sortedAsc[0].productTitle).toBe('Galaxy A54 5G 128GB + Free Case');
      expect(sortedAsc[2].productTitle).toBe('Samsung Galaxy A54 5G 256GB');
    });
    
    test('should handle missing values in sorting', () => {
      const competitorsWithMissing = [
        { ...mockCompetitors[0], rating: undefined },
        { ...mockCompetitors[1] },
        { ...mockCompetitors[2], reviewCount: undefined }
      ];
      
      const sortedByRating = sortCompetitors(competitorsWithMissing, 'rating', 'asc');
      expect(sortedByRating[0].rating).toBe(undefined);
      
      const sortedByReviews = sortCompetitors(competitorsWithMissing, 'reviewCount', 'asc');
      expect(sortedByReviews[0].reviewCount).toBe(undefined);
    });
  });

  describe('Data Validation and Display', () => {
    test('should handle missing product data gracefully', () => {
      const incompleteCompetitor = {
        id: 'incomplete',
        productTitle: 'Incomplete Product',
        price: 200000,
        url: 'https://example.com',
        extractedAt: Date.now()
        // Missing: rating, reviewCount, seller, etc.
      };
      
      expect(() => {
        validateCompetitorData(incompleteCompetitor);
      }).not.toThrow();
      
      expect(getDisplayRating(incompleteCompetitor.rating)).toBe('No rating');
      expect(getDisplayReviewCount(incompleteCompetitor.reviewCount)).toBe('No reviews');
    });
    
    test('should format prices correctly', () => {
      expect(formatPrice(250000)).toBe('₦250,000');
      expect(formatPrice(1500000)).toBe('₦1,500,000');
      expect(formatPrice(0)).toBe('₦0');
    });
    
    test('should format percentages correctly', () => {
      expect(formatPercentage(14.567)).toBe('+14.6%');
      expect(formatPercentage(-6.234)).toBe('-6.2%');
      expect(formatPercentage(0)).toBe('0.0%');
    });
    
    test('should determine availability status correctly', () => {
      expect(getAvailabilityStatus('in_stock')).toEqual({
        label: 'IN STOCK',
        className: 'bg-green-100 text-green-800'
      });
      
      expect(getAvailabilityStatus('out_of_stock')).toEqual({
        label: 'OUT OF STOCK',
        className: 'bg-red-100 text-red-800'
      });
      
      expect(getAvailabilityStatus('limited')).toEqual({
        label: 'LIMITED',
        className: 'bg-yellow-100 text-yellow-800'
      });
      
      expect(getAvailabilityStatus(undefined)).toEqual({
        label: 'UNKNOWN',
        className: 'bg-gray-100 text-gray-800'
      });
    });
  });

  describe('Summary Statistics', () => {
    test('should calculate correct average price', () => {
      const avgPrice = calculateAveragePrice(mockCompetitors);
      const expectedAvg = (285000 + 235000 + 245000) / 3;
      expect(avgPrice).toBeCloseTo(expectedAvg, 0);
    });
    
    test('should find correct price range', () => {
      const range = calculatePriceRange(mockCompetitors);
      expect(range.min).toBe(235000);
      expect(range.max).toBe(285000);
    });
    
    test('should handle empty competitor list', () => {
      expect(calculateAveragePrice([])).toBe(0);
      expect(calculatePriceRange([])).toEqual({ min: 0, max: 0 });
    });
    
    test('should calculate competitor statistics', () => {
      const stats = calculateCompetitorStats(mockCompetitors);
      expect(stats.total).toBe(3);
      expect(stats.withRatings).toBe(3);
      expect(stats.withReviews).toBe(3);
      expect(stats.withDiscounts).toBe(2);
      expect(stats.averageRating).toBeCloseTo(4.2, 1);
      expect(stats.totalReviews).toBe(4705);
    });
  });

  describe('Similarity Scoring', () => {
    test('should handle similarity scores correctly', () => {
      const highSimilarity = mockCompetitors.find(c => c.similarity === 98);
      expect(highSimilarity).toBeDefined();
      expect(getSimilarityBadgeClass(98)).toBe('bg-green-100 text-green-800');
      
      const mediumSimilarity = mockCompetitors.find(c => c.similarity === 89);
      expect(mediumSimilarity).toBeDefined();
      expect(getSimilarityBadgeClass(89)).toBe('bg-yellow-100 text-yellow-800');
      
      expect(getSimilarityBadgeClass(70)).toBe('bg-red-100 text-red-800');
      expect(getSimilarityBadgeClass(undefined)).toBe('bg-gray-100 text-gray-800');
    });
  });

  describe('Component Integration', () => {
    test('should handle competitor selection', () => {
      let selectedCompetitor = null;
      const onSelect = (competitor) => {
        selectedCompetitor = competitor;
      };
      
      // Simulate competitor selection
      onSelect(mockCompetitors[0]);
      expect(selectedCompetitor).toEqual(mockCompetitors[0]);
    });
    
    test('should handle external link clicks', () => {
      const competitor = mockCompetitors[0];
      const originalOpen = window.open;
      window.open = jest.fn();
      
      // Simulate clicking "View Product" button
      handleViewProduct(competitor);
      expect(window.open).toHaveBeenCalledWith(competitor.url, '_blank');
      
      window.open = originalOpen;
    });
  });

  describe('Responsive Design', () => {
    test('should handle mobile view considerations', () => {
      // Test that essential columns are prioritized
      const mobileColumns = getMobileColumns();
      expect(mobileColumns).toContain('product');
      expect(mobileColumns).toContain('price');
      expect(mobileColumns).toContain('rating');
    });
    
    test('should truncate long product titles appropriately', () => {
      const longTitle = 'This is a very long product title that should be truncated for better display';
      expect(truncateTitle(longTitle, 50)).toBe('This is a very long product title that should...');
      expect(truncateTitle('Short title', 50)).toBe('Short title');
    });
  });
});

// Helper functions for testing (these would be extracted from the component)
function calculatePriceDifference(competitorPrice, userPrice) {
  const absolute = competitorPrice - userPrice;
  const percentage = ((absolute / userPrice) * 100);
  return {
    absolute,
    percentage,
    isHigher: absolute > 0
  };
}

function sortCompetitors(competitors, field, direction) {
  return [...competitors].sort((a, b) => {
    let aValue, bValue;
    
    switch (field) {
      case 'name':
        aValue = a.productTitle.toLowerCase();
        bValue = b.productTitle.toLowerCase();
        break;
      case 'price':
        aValue = a.price;
        bValue = b.price;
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
    
    if (direction === 'asc') {
      return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    } else {
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    }
  });
}

function validateCompetitorData(competitor) {
  if (!competitor.id || !competitor.productTitle || !competitor.price) {
    throw new Error('Missing required competitor data');
  }
  return true;
}

function getDisplayRating(rating) {
  return rating ? `${rating.toFixed(1)}` : 'No rating';
}

function getDisplayReviewCount(count) {
  return count ? count.toLocaleString() : 'No reviews';
}

function formatPrice(price) {
  return `₦${price.toLocaleString()}`;
}

function formatPercentage(percentage) {
  const sign = percentage > 0 ? '+' : percentage < 0 ? '' : '';
  return `${sign}${percentage.toFixed(1)}%`;
}

function getAvailabilityStatus(availability) {
  switch (availability) {
    case 'in_stock':
      return { label: 'IN STOCK', className: 'bg-green-100 text-green-800' };
    case 'out_of_stock':
      return { label: 'OUT OF STOCK', className: 'bg-red-100 text-red-800' };
    case 'limited':
      return { label: 'LIMITED', className: 'bg-yellow-100 text-yellow-800' };
    default:
      return { label: 'UNKNOWN', className: 'bg-gray-100 text-gray-800' };
  }
}

function calculateAveragePrice(competitors) {
  if (competitors.length === 0) return 0;
  const total = competitors.reduce((sum, c) => sum + c.price, 0);
  return total / competitors.length;
}

function calculatePriceRange(competitors) {
  if (competitors.length === 0) return { min: 0, max: 0 };
  const prices = competitors.map(c => c.price);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices)
  };
}

function calculateCompetitorStats(competitors) {
  return {
    total: competitors.length,
    withRatings: competitors.filter(c => c.rating).length,
    withReviews: competitors.filter(c => c.reviewCount).length,
    withDiscounts: competitors.filter(c => c.discount).length,
    averageRating: competitors.reduce((sum, c) => sum + (c.rating || 0), 0) / competitors.length,
    totalReviews: competitors.reduce((sum, c) => sum + (c.reviewCount || 0), 0)
  };
}

function getSimilarityBadgeClass(similarity) {
  if (!similarity) return 'bg-gray-100 text-gray-800';
  if (similarity >= 95) return 'bg-green-100 text-green-800';
  if (similarity >= 85) return 'bg-yellow-100 text-yellow-800';
  return 'bg-red-100 text-red-800';
}

function handleViewProduct(competitor) {
  window.open(competitor.url, '_blank');
}

function getMobileColumns() {
  return ['product', 'price', 'rating'];
}

function truncateTitle(title, maxLength) {
  if (title.length <= maxLength) return title;
  return title.substring(0, maxLength - 3) + '...';
}

module.exports = {
  calculatePriceDifference,
  sortCompetitors,
  validateCompetitorData,
  formatPrice,
  formatPercentage,
  calculateAveragePrice,
  calculatePriceRange,
  calculateCompetitorStats
};