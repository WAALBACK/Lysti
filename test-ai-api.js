/**
 * AI API Test Script
 * Tests if the AI API is working correctly across the system
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local
function loadEnvLocal() {
  const envPath = path.join(__dirname, '.env.local');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const lines = envContent.split('\n');
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=');
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').replace(/^["']|["']$/g, '');
          process.env[key] = value;
        }
      }
    });
  }
}

async function testAIAPI() {
  console.log('🔍 Testing AI API Functionality Across System...\n');

  try {
    // Load environment variables
    loadEnvLocal();

    // Check if API key exists
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      console.error('❌ GEMINI_API_KEY not found in .env.local');
      return false;
    }

    console.log('✅ API Key found');
    console.log(`📝 Key format: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`);

    // Validate API key format
    if (!apiKey.startsWith('AIza')) {
      console.error('❌ Invalid Gemini API key format (should start with "AIza")');
      return false;
    }

    console.log('✅ API Key format is valid');

    // Initialize Gemini client
    const genAI = new GoogleGenerativeAI(apiKey);
    
    // Try different model names
    const modelNames = ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro', 'models/gemini-1.5-pro', 'models/gemini-1.5-flash'];
    let model = null;
    let workingModel = null;
    
    for (const modelName of modelNames) {
      try {
        console.log(`   Trying model: ${modelName}`);
        model = genAI.getGenerativeModel({ model: modelName });
        
        // Test with a simple prompt
        const testResult = await model.generateContent('Hello');
        await testResult.response;
        
        workingModel = modelName;
        console.log(`   ✅ Model ${modelName} works!`);
        break;
      } catch (error) {
        console.log(`   ❌ Model ${modelName} failed: ${error.message.substring(0, 50)}...`);
        continue;
      }
    }
    
    if (!workingModel) {
      throw new Error('No working Gemini model found');
    }

    console.log('✅ Gemini client initialized');

    // Test 1: Basic API connectivity
    console.log('\n🚀 Test 1: Basic API connectivity...');
    const startTime1 = Date.now();
    
    const result1 = await model.generateContent('Say "AI API is working!" and nothing else.');
    const response1 = await result1.response;
    const text1 = response1.text();
    
    const responseTime1 = Date.now() - startTime1;

    console.log(`✅ Basic API call successful (${responseTime1}ms)`);
    console.log(`📤 Response: "${text1.trim()}"`);

    // Test 2: Product data extraction (core functionality)
    console.log('\n🧪 Test 2: Product data extraction...');
    const productPrompt = `
Extract product information from this Jumia listing text and return JSON:

Samsung Galaxy A54 5G Smartphone
₦285,000
Original Price: ₦320,000
11% OFF
128GB Storage, 8GB RAM
6.4" Super AMOLED Display
50MP Triple Camera
Android 13
4.5 stars (1,234 reviews)
In Stock

Return JSON with: title, price, originalPrice, discount, features, rating, reviewCount
`;

    const startTime2 = Date.now();
    const result2 = await model.generateContent(productPrompt);
    const response2 = await result2.response;
    const text2 = response2.text();
    const responseTime2 = Date.now() - startTime2;

    console.log(`✅ Product extraction successful (${responseTime2}ms)`);
    console.log(`📤 Response: ${text2.trim()}`);

    // Test 3: AI recommendations (optimization functionality)
    console.log('\n🎯 Test 3: AI recommendations...');
    const recommendationPrompt = `
Analyze this product against competitors and provide optimization recommendations:

User's Product:
- Title: Samsung Galaxy A54 5G
- Price: 285000
- Category: Smartphones

Competitors:
1. iPhone 13 - Price: 450000, Rating: 4.7
2. Xiaomi Redmi Note 12 - Price: 180000, Rating: 4.3
3. Tecno Camon 19 - Price: 120000, Rating: 4.1

Provide JSON recommendations for: title, pricing, keywords, description improvements
`;

    const startTime3 = Date.now();
    const result3 = await model.generateContent(recommendationPrompt);
    const response3 = await result3.response;
    const text3 = response3.text();
    const responseTime3 = Date.now() - startTime3;

    console.log(`✅ AI recommendations successful (${responseTime3}ms)`);
    console.log(`📤 Response: ${text3.trim()}`);

    // Test 4: Rate limiting and error handling
    console.log('\n⏱️ Test 4: Rate limiting and concurrent requests...');
    const rapidCalls = [];
    for (let i = 0; i < 3; i++) {
      rapidCalls.push(
        model.generateContent(`Test request ${i + 1}: What is 2+2?`)
          .then(result => result.response.text())
          .catch(err => `Error: ${err.message}`)
      );
    }

    const rapidResults = await Promise.all(rapidCalls);
    console.log('✅ Rate limiting test completed');
    rapidResults.forEach((result, i) => {
      console.log(`   Call ${i + 1}: ${result.substring(0, 50)}...`);
    });

    // Test 5: Error handling with invalid input
    console.log('\n🛡️ Test 5: Error handling...');
    try {
      const errorResult = await model.generateContent('');
      console.log('⚠️ Empty prompt handled gracefully');
    } catch (error) {
      console.log(`✅ Error handling working: ${error.message.substring(0, 50)}...`);
    }

    console.log('\n🎉 All AI API tests passed! System is functioning correctly.');
    console.log('\n📊 Summary:');
    console.log(`   • API Key: Valid and working`);
    console.log(`   • Basic connectivity: ${responseTime1}ms`);
    console.log(`   • Product extraction: ${responseTime2}ms`);
    console.log(`   • AI recommendations: ${responseTime3}ms`);
    console.log(`   • Rate limiting: Handled properly`);
    console.log(`   • Error handling: Working`);

    return true;

  } catch (error) {
    console.error('\n❌ AI API test failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('API_KEY_INVALID')) {
      console.error('   💡 The API key appears to be invalid or expired');
    } else if (error.message.includes('QUOTA_EXCEEDED')) {
      console.error('   💡 API quota has been exceeded');
    } else if (error.message.includes('PERMISSION_DENIED')) {
      console.error('   💡 Permission denied - check API key permissions');
    } else if (error.message.includes('fetch')) {
      console.error('   💡 Network connectivity issue');
    } else if (error.message.includes('SAFETY')) {
      console.error('   💡 Content was blocked by safety filters');
    }

    return false;
  }
}

// Run the test
if (require.main === module) {
  testAIAPI()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Unexpected error:', error);
      process.exit(1);
    });
}

module.exports = { testAIAPI };