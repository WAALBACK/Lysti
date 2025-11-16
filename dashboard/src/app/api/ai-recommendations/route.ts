import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { scrapedDataService } from '@/services/scrapedDataService';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting (20 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 20, 60 * 1000);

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

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'titles' | 'descriptions' | 'both'
    const category = searchParams.get('category');
    const region = searchParams.get('region') as JumiaRegion;
    const brand = searchParams.get('brand');
    const priceMin = searchParams.get('priceMin');
    const priceMax = searchParams.get('priceMax');
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!type || !['titles', 'descriptions', 'both'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid type parameter. Must be "titles", "descriptions", or "both"' },
        { status: 400 }
      );
    }

    // Query scraped data based on filters
    let products: any[] = [];

    if (category) {
      products = await scrapedDataService.getScrapedProductsByCategory(category, limit * 2);
    } else if (region) {
      // Search by region if no category specified
      const marketplaceData = await scrapedDataService.getMarketplaceDataByRegion(region, 10);
      products = marketplaceData.flatMap(data => data.products);
    } else {
      // Get recent products from user's data
      const marketplaceData = await scrapedDataService.getMarketplaceDataByUserId(session.user.id, undefined, 10);
      products = marketplaceData.flatMap(data => data.products);
    }

    // Apply additional filters
    if (brand) {
      products = products.filter(product => 
        product.title?.toLowerCase().includes(brand.toLowerCase()) ||
        product.description?.toLowerCase().includes(brand.toLowerCase())
      );
    }

    if (priceMin || priceMax) {
      const minPrice = priceMin ? parseFloat(priceMin) : 0;
      const maxPrice = priceMax ? parseFloat(priceMax) : Infinity;
      products = products.filter(product => {
        const price = product.discountedPrice || product.originalPrice;
        return price >= minPrice && price <= maxPrice;
      });
    }

    // Extract titles and descriptions based on type
    const result: any = {};

    if (type === 'titles' || type === 'both') {
      result.titles = products
        .filter(product => product.title && product.title.trim().length > 0)
        .slice(0, limit)
        .map(product => ({
          title: product.title,
          category: product.category,
          price: product.discountedPrice || product.originalPrice,
          currency: product.currency,
          rating: product.verifiedRating,
          reviewCount: product.reviewCount,
          sourceUrl: product.sourceUrl
        }));
    }

    if (type === 'descriptions' || type === 'both') {
      result.descriptions = products
        .filter(product => product.description && product.description.trim().length > 0)
        .slice(0, limit)
        .map(product => ({
          description: product.description,
          title: product.title,
          category: product.category,
          mainFeatures: product.mainFeatures,
          keyFeatures: product.keyFeatures,
          specifications: product.specifications,
          price: product.discountedPrice || product.originalPrice,
          currency: product.currency,
          rating: product.verifiedRating,
          reviewCount: product.reviewCount,
          sourceUrl: product.sourceUrl
        }));
    }

    return NextResponse.json({
      success: true,
      type,
      filters: {
        category,
        region,
        brand,
        priceRange: priceMin || priceMax ? { min: priceMin, max: priceMax } : null
      },
      totalProducts: products.length,
      ...result
    });

  } catch (error) {
    console.error('Error fetching AI recommendation data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch recommendation data' },
      { status: 500 }
    );
  }
}