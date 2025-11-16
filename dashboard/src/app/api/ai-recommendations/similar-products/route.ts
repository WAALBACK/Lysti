import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { scrapedDataService } from '@/services/scrapedDataService';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

interface ProductSimilarityRequest {
  title?: string;
  category?: string;
  brand?: string;
  priceRange?: {
    min: number;
    max: number;
  };
  region?: JumiaRegion;
  limit?: number;
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (15 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 15, 60 * 1000);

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

    const body: ProductSimilarityRequest = await request.json();
    const { title, category, brand, priceRange, region, limit = 10 } = body;

    if (!title && !category && !brand) {
      return NextResponse.json(
        { error: 'At least one of title, category, or brand must be provided' },
        { status: 400 }
      );
    }

    let products: any[] = [];

    // Start with category-based search if available
    if (category) {
      products = await scrapedDataService.getScrapedProductsByCategory(category, limit * 3);
    } else if (region) {
      const marketplaceData = await scrapedDataService.getMarketplaceDataByRegion(region, 20);
      products = marketplaceData.flatMap(data => data.products);
    } else {
      // Fallback to user's data
      const marketplaceData = await scrapedDataService.getMarketplaceDataByUserId(session.user.id, undefined, 20);
      products = marketplaceData.flatMap(data => data.products);
    }

    // Calculate similarity scores
    const scoredProducts = products.map(product => {
      let score = 0;
      const reasons: string[] = [];

      // Title similarity (using simple keyword matching)
      if (title && product.title) {
        const titleWords = title.toLowerCase().split(' ').filter(word => word.length > 2);
        const productTitleWords = product.title.toLowerCase().split(' ');
        const matchingWords = titleWords.filter(word => 
          productTitleWords.some(pWord => pWord.includes(word) || word.includes(pWord))
        );
        const titleSimilarity = matchingWords.length / titleWords.length;
        score += titleSimilarity * 40; // 40% weight for title similarity
        if (titleSimilarity > 0.3) {
          reasons.push(`Title similarity: ${Math.round(titleSimilarity * 100)}%`);
        }
      }

      // Category exact match
      if (category && product.category) {
        if (product.category.toLowerCase() === category.toLowerCase()) {
          score += 30; // 30% weight for exact category match
          reasons.push('Exact category match');
        } else if (product.category.toLowerCase().includes(category.toLowerCase()) || 
                   category.toLowerCase().includes(product.category.toLowerCase())) {
          score += 15; // 15% weight for partial category match
          reasons.push('Partial category match');
        }
      }

      // Brand similarity
      if (brand && (product.title || product.description)) {
        const productText = `${product.title || ''} ${product.description || ''}`.toLowerCase();
        if (productText.includes(brand.toLowerCase())) {
          score += 20; // 20% weight for brand match
          reasons.push('Brand match');
        }
      }

      // Price range similarity
      if (priceRange) {
        const productPrice = product.discountedPrice || product.originalPrice;
        const rangeMid = (priceRange.min + priceRange.max) / 2;
        const rangeSize = priceRange.max - priceRange.min;
        const priceDiff = Math.abs(productPrice - rangeMid);
        
        if (productPrice >= priceRange.min && productPrice <= priceRange.max) {
          score += 10; // 10% weight for price in range
          reasons.push('Price in target range');
        } else if (priceDiff <= rangeSize) {
          score += 5; // 5% weight for price near range
          reasons.push('Price near target range');
        }
      }

      // Boost score for products with good ratings and reviews
      if (product.verifiedRating && product.verifiedRating >= 4.0) {
        score += 5;
        reasons.push('High rating');
      }

      if (product.reviewCount && product.reviewCount >= 10) {
        score += 3;
        reasons.push('Many reviews');
      }

      return {
        ...product,
        similarityScore: Math.round(score),
        matchingReasons: reasons
      };
    });

    // Filter and sort by similarity score
    const similarProducts = scoredProducts
      .filter(product => product.similarityScore > 10) // Minimum threshold
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, limit);

    return NextResponse.json({
      success: true,
      query: { title, category, brand, priceRange, region },
      totalMatches: similarProducts.length,
      products: similarProducts.map(product => ({
        id: product.id,
        title: product.title,
        description: product.description,
        category: product.category,
        price: product.discountedPrice || product.originalPrice,
        currency: product.currency,
        rating: product.verifiedRating,
        reviewCount: product.reviewCount,
        mainFeatures: product.mainFeatures,
        keyFeatures: product.keyFeatures,
        specifications: product.specifications,
        similarityScore: product.similarityScore,
        matchingReasons: product.matchingReasons,
        sourceUrl: product.sourceUrl
      }))
    });

  } catch (error) {
    console.error('Error finding similar products:', error);
    return NextResponse.json(
      { error: 'Failed to find similar products' },
      { status: 500 }
    );
  }
}