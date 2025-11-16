import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { scrapedDataService } from '@/services/scrapedDataService';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

interface ContentPattern {
  pattern: string;
  frequency: number;
  examples: string[];
  avgRating?: number;
  avgReviewCount?: number;
}

interface ContentAnalysisRequest {
  type: 'titles' | 'descriptions' | 'features';
  category?: string;
  region?: JumiaRegion;
  minRating?: number;
  minReviews?: number;
  limit?: number;
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (10 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 10, 60 * 1000);

    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': new Date(resetTime).toISOString(),
          }
        }
      );
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: ContentAnalysisRequest = await request.json();
    const { type, category, region, minRating = 3.5, minReviews = 5, limit = 50 } = body;

    if (!type || !['titles', 'descriptions', 'features'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid type parameter. Must be "titles", "descriptions", or "features"' },
        { status: 400 }
      );
    }

    let products: any[] = [];

    // Get products based on filters
    if (category) {
      products = await scrapedDataService.getScrapedProductsByCategory(category, limit * 2);
    } else if (region) {
      const marketplaceData = await scrapedDataService.getMarketplaceDataByRegion(region, 20);
      products = marketplaceData.flatMap(data => data.products);
    } else {
      const marketplaceData = await scrapedDataService.getMarketplaceDataByUserId(session.user.id, undefined, 20);
      products = marketplaceData.flatMap(data => data.products);
    }

    // Filter by quality metrics
    const qualityProducts = products.filter(product => {
      const rating = product.verifiedRating || 0;
      const reviews = product.reviewCount || 0;
      return rating >= minRating && reviews >= minReviews;
    });

    let patterns: ContentPattern[] = [];

    if (type === 'titles') {
      patterns = analyzeTitlePatterns(qualityProducts);
    } else if (type === 'descriptions') {
      patterns = analyzeDescriptionPatterns(qualityProducts);
    } else if (type === 'features') {
      patterns = analyzeFeaturePatterns(qualityProducts);
    }

    return NextResponse.json({
      success: true,
      type,
      filters: { category, region, minRating, minReviews },
      totalProducts: products.length,
      qualityProducts: qualityProducts.length,
      patterns: patterns.slice(0, 20) // Return top 20 patterns
    });

  } catch (error) {
    console.error('Error analyzing content patterns:', error);
    return NextResponse.json(
      { error: 'Failed to analyze content patterns' },
      { status: 500 }
    );
  }
}

function analyzeTitlePatterns(products: any[]): ContentPattern[] {
  const patterns = new Map<string, {
    count: number;
    examples: string[];
    ratings: number[];
    reviewCounts: number[];
  }>();

  products.forEach(product => {
    if (!product.title) return;

    const title = product.title.toLowerCase();
    
    // Extract common patterns
    const titlePatterns = [
      // Brand + Model patterns
      /^(\w+)\s+(\w+\s*\d+)/,
      // Adjective + Product patterns
      /(premium|professional|advanced|smart|wireless|portable|digital)\s+\w+/,
      // Size/Capacity patterns
      /(\d+(?:gb|tb|inch|"|ml|l|kg|g))/,
      // Color patterns
      /(black|white|red|blue|green|silver|gold|pink|grey|gray)\s+/,
      // Feature patterns
      /(waterproof|bluetooth|wifi|usb|hd|4k|led|lcd)/,
      // Bundle patterns
      /(set|pack|bundle|kit|combo)/,
      // Quality indicators
      /(original|genuine|authentic|certified|official)/
    ];

    titlePatterns.forEach(pattern => {
      const match = title.match(pattern);
      if (match) {
        const patternKey = match[1] || match[0];
        if (!patterns.has(patternKey)) {
          patterns.set(patternKey, {
            count: 0,
            examples: [],
            ratings: [],
            reviewCounts: []
          });
        }
        
        const patternData = patterns.get(patternKey)!;
        patternData.count++;
        if (patternData.examples.length < 5) {
          patternData.examples.push(product.title);
        }
        if (product.verifiedRating) patternData.ratings.push(product.verifiedRating);
        if (product.reviewCount) patternData.reviewCounts.push(product.reviewCount);
      }
    });
  });

  return Array.from(patterns.entries())
    .map(([pattern, data]) => ({
      pattern,
      frequency: data.count,
      examples: data.examples,
      avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : undefined,
      avgReviewCount: data.reviewCounts.length > 0 ? data.reviewCounts.reduce((a, b) => a + b, 0) / data.reviewCounts.length : undefined
    }))
    .sort((a, b) => b.frequency - a.frequency);
}

function analyzeDescriptionPatterns(products: any[]): ContentPattern[] {
  const patterns = new Map<string, {
    count: number;
    examples: string[];
    ratings: number[];
    reviewCounts: number[];
  }>();

  products.forEach(product => {
    if (!product.description) return;

    const description = product.description.toLowerCase();
    
    // Extract common description patterns
    const descriptionPatterns = [
      // Benefit statements
      /(perfect for|ideal for|great for|suitable for)/,
      // Quality assurance
      /(high quality|premium quality|superior|durable|long-lasting)/,
      // Feature highlights
      /(features include|comes with|equipped with|includes)/,
      // Compatibility
      /(compatible with|works with|supports)/,
      // Warranty/guarantee
      /(warranty|guarantee|return policy)/,
      // Material descriptions
      /(made from|crafted from|constructed with)/,
      // Size/dimension patterns
      /(\d+\s*x\s*\d+|dimensions|measurements)/,
      // Usage scenarios
      /(home|office|outdoor|indoor|travel|portable)/
    ];

    descriptionPatterns.forEach(pattern => {
      const match = description.match(pattern);
      if (match) {
        const patternKey = match[1] || match[0];
        if (!patterns.has(patternKey)) {
          patterns.set(patternKey, {
            count: 0,
            examples: [],
            ratings: [],
            reviewCounts: []
          });
        }
        
        const patternData = patterns.get(patternKey)!;
        patternData.count++;
        if (patternData.examples.length < 3) {
          // Extract a snippet around the pattern
          const index = description.indexOf(match[0]);
          const snippet = description.substring(Math.max(0, index - 20), index + match[0].length + 20);
          patternData.examples.push(snippet);
        }
        if (product.verifiedRating) patternData.ratings.push(product.verifiedRating);
        if (product.reviewCount) patternData.reviewCounts.push(product.reviewCount);
      }
    });
  });

  return Array.from(patterns.entries())
    .map(([pattern, data]) => ({
      pattern,
      frequency: data.count,
      examples: data.examples,
      avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : undefined,
      avgReviewCount: data.reviewCounts.length > 0 ? data.reviewCounts.reduce((a, b) => a + b, 0) / data.reviewCounts.length : undefined
    }))
    .sort((a, b) => b.frequency - a.frequency);
}

function analyzeFeaturePatterns(products: any[]): ContentPattern[] {
  const patterns = new Map<string, {
    count: number;
    examples: string[];
    ratings: number[];
    reviewCounts: number[];
  }>();

  products.forEach(product => {
    const features = [
      ...(product.mainFeatures || []),
      ...(product.keyFeatures || []),
      ...Object.values(product.specifications || {})
    ];

    features.forEach(feature => {
      if (typeof feature === 'string' && feature.trim().length > 0) {
        const featureKey = feature.toLowerCase().trim();
        
        if (!patterns.has(featureKey)) {
          patterns.set(featureKey, {
            count: 0,
            examples: [],
            ratings: [],
            reviewCounts: []
          });
        }
        
        const patternData = patterns.get(featureKey)!;
        patternData.count++;
        if (patternData.examples.length < 5) {
          patternData.examples.push(feature);
        }
        if (product.verifiedRating) patternData.ratings.push(product.verifiedRating);
        if (product.reviewCount) patternData.reviewCounts.push(product.reviewCount);
      }
    });
  });

  return Array.from(patterns.entries())
    .map(([pattern, data]) => ({
      pattern,
      frequency: data.count,
      examples: data.examples,
      avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : undefined,
      avgReviewCount: data.reviewCounts.length > 0 ? data.reviewCounts.reduce((a, b) => a + b, 0) / data.reviewCounts.length : undefined
    }))
    .sort((a, b) => b.frequency - a.frequency);
}