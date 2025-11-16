import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { FirestoreService } from '@/services/firestore-service';
import { scrapedDataService } from '@/services/scrapedDataService';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (5 requests per minute for category suggestions)
    const { allowed, remaining, resetTime } = rateLimit(request, 5, 60 * 1000);

    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': new Date(resetTime).toISOString(),
          }
        }
      );
    }

    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { userProduct, currentCategory, region } = body;

    // Validate required fields
    if (!userProduct) {
      return NextResponse.json(
        { error: 'User product data is required' },
        { status: 400 }
      );
    }

    if (!region) {
      return NextResponse.json(
        { error: 'Region is required' },
        { status: 400 }
      );
    }

    // Get all available categories
    const firestoreService = new FirestoreService();
    const allCategories = await firestoreService.getCategories();

    // Analyze product attributes to suggest better categories
    const suggestions = await generateCategorySuggestions({
      userProduct,
      currentCategory,
      region,
      allCategories,
      userId: session.user.id
    });

    return NextResponse.json({
      success: true,
      data: suggestions,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Category suggestions error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('No category data available')) {
        return NextResponse.json(
          {
            error: 'No category data available for analysis.',
            code: 'NO_CATEGORY_DATA'
          },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      {
        error: 'Category suggestions failed. Please try again.',
        code: 'SUGGESTION_FAILED'
      },
      { status: 500 }
    );
  }
}

async function generateCategorySuggestions({ userProduct, currentCategory, region, allCategories, userId }) {
  const suggestions = [];

  // Extract product attributes for analysis
  const productAttributes = extractProductAttributes(userProduct);

  // Query scraped data to find similar products and their categories
  try {
    const scrapedData = await scrapedDataService.getMarketplaceDataByUserId(
      userId,
      region as any,
      50 // Get more data for analysis
    );

    // Analyze category patterns from scraped data
    const categoryAnalysis = analyzeCategoryPatterns(scrapedData, productAttributes);

    // Score categories based on product attributes match
    const scoredCategories = scoreCategories(allCategories, productAttributes, categoryAnalysis, currentCategory);

    // Generate suggestions
    suggestions.push(...scoredCategories.slice(0, 5).map(cat => ({
      categoryId: cat.id,
      categoryName: cat.name,
      confidence: cat.score,
      reasoning: cat.reasoning,
      isCurrentCategory: cat.id === currentCategory
    })));

  } catch (error) {
    console.warn('Error analyzing scraped data for categories:', error);
    // Fallback to basic attribute-based suggestions
    const basicSuggestions = generateBasicCategorySuggestions(allCategories, productAttributes, currentCategory);
    suggestions.push(...basicSuggestions);
  }

  return {
    suggestions,
    currentCategory,
    analysis: {
      productAttributes,
      totalCategoriesAnalyzed: allCategories.length
    }
  };
}

function extractProductAttributes(userProduct) {
  const attributes = {
    hasBrand: !!userProduct.brand,
    hasModel: !!userProduct.model,
    hasColor: !!userProduct.color,
    hasSize: !!userProduct.size,
    hasWeight: !!userProduct.weight,
    hasDimensions: !!(userProduct.length || userProduct.width || userProduct.height),
    hasPrice: !!userProduct.price,
    priceRange: getPriceRange(userProduct.price),
    keywords: extractKeywords(userProduct.name || '', userProduct.description || ''),
    category: userProduct.category
  };

  return attributes;
}

function getPriceRange(price) {
  if (!price) return 'unknown';

  const numPrice = parseFloat(price);
  if (numPrice < 1000) return 'budget';
  if (numPrice < 5000) return 'mid-range';
  if (numPrice < 20000) return 'premium';
  return 'luxury';
}

function extractKeywords(name, description) {
  const text = `${name} ${description}`.toLowerCase();
  const keywords = [];

  // Common product type keywords
  const productTypes = [
    'phone', 'laptop', 'tablet', 'watch', 'headphone', 'speaker', 'camera',
    'shirt', 'dress', 'shoe', 'bag', 'watch', 'jewelry',
    'book', 'toy', 'game', 'furniture', 'appliance'
  ];

  productTypes.forEach(type => {
    if (text.includes(type)) {
      keywords.push(type);
    }
  });

  return keywords;
}

function analyzeCategoryPatterns(scrapedData, productAttributes) {
  const categoryStats = {};

  scrapedData.forEach(item => {
    if (item.data && Array.isArray(item.data.products)) {
      item.data.products.forEach(product => {
        const category = product.category;
        if (!category) return;

        if (!categoryStats[category]) {
          categoryStats[category] = {
            count: 0,
            avgPrice: 0,
            brands: new Set(),
            keywords: new Set()
          };
        }

        categoryStats[category].count++;
        if (product.originalPrice) {
          categoryStats[category].avgPrice =
            (categoryStats[category].avgPrice + parseFloat(product.originalPrice)) / 2;
        }

        if (product.brand) {
          categoryStats[category].brands.add(product.brand);
        }

        // Extract keywords from product names
        const productKeywords = extractKeywords(product.name || '', product.description || '');
        productKeywords.forEach(keyword => {
          categoryStats[category].keywords.add(keyword);
        });
      });
    }
  });

  return categoryStats;
}

function scoreCategories(allCategories, productAttributes, categoryAnalysis, currentCategory) {
  return allCategories.map(category => {
    let score = 50; // Base score
    let reasoning = [];

    // Keyword matching
    const categoryName = category.name.toLowerCase();
    const matchingKeywords = productAttributes.keywords.filter(keyword =>
      categoryName.includes(keyword)
    );

    if (matchingKeywords.length > 0) {
      score += matchingKeywords.length * 15;
      reasoning.push(`Matches keywords: ${matchingKeywords.join(', ')}`);
    }

    // Price range compatibility
    const categoryStats = categoryAnalysis[category.name];
    if (categoryStats && categoryStats.avgPrice) {
      const categoryPriceRange = getPriceRange(categoryStats.avgPrice);
      if (categoryPriceRange === productAttributes.priceRange) {
        score += 10;
        reasoning.push(`Price range matches category average`);
      }
    }

    // Brand presence in category
    if (categoryStats && productAttributes.hasBrand && categoryStats.brands.size > 0) {
      score += 5;
      reasoning.push(`Category contains branded products`);
    }

    // Current category bonus (slight preference for staying in current)
    if (category.id === currentCategory) {
      score += 2;
      reasoning.push(`Current category`);
    }

    // Product attribute bonuses
    if (productAttributes.hasModel && categoryName.includes('electronics')) {
      score += 8;
      reasoning.push(`Product has model number, suitable for electronics`);
    }

    if (productAttributes.hasColor && categoryName.includes('fashion')) {
      score += 6;
      reasoning.push(`Product has color attribute, suitable for fashion`);
    }

    if (productAttributes.hasSize && (categoryName.includes('fashion') || categoryName.includes('shoe'))) {
      score += 6;
      reasoning.push(`Product has size attribute, suitable for apparel/footwear`);
    }

    return {
      ...category,
      score: Math.min(100, score),
      reasoning: reasoning.join('; ')
    };
  }).sort((a, b) => b.score - a.score);
}

function generateBasicCategorySuggestions(allCategories, productAttributes, currentCategory) {
  // Fallback when no scraped data is available
  return allCategories
    .filter(cat => cat.id !== currentCategory)
    .slice(0, 3)
    .map(cat => ({
      categoryId: cat.id,
      categoryName: cat.name,
      confidence: 60,
      reasoning: 'Basic suggestion based on product attributes',
      isCurrentCategory: false
    }));
}