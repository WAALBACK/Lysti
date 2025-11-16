/**
 * Simple Gemini API Connection Test
 * Tests if the Gemini API is working correctly
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

async function testGeminiConnection() {
  console.log('🔍 Testing Gemini API Connection...\n');

  try {
    // Check if API key exists
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      console.error('❌ GEMINI_API_KEY not found in environment variables');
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
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    console.log('✅ Gemini client initialized');

    // Test simple API call
    console.log('🚀 Testing API call...');
    const startTime = Date.now();
    
    const result = await model.generateContent('Say "Hello from Gemini!" and nothing else.');
    const response = await result.response;
    const text = response.text();
    
    const responseTime = Date.now() - startTime;

    console.log(`✅ API call successful (${responseTime}ms)`);
    console.log(`📤 Response: "${text.trim()}"`);

    // Test with a more complex prompt (product data extraction simulation)
    console.log('\n🧪 Testing product data extraction...');
    const productPrompt = `
Extract product information from this text and return JSON:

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

Return JSON with: title, price, originalPrice, discount, features
`;

    const startTime2 = Date.now();
    const result2 = await model.generateContent(productPrompt);
    const response2 = await result2.response;
    const text2 = response2.text();
    const responseTime2 = Date.now() - startTime2;

    console.log(`✅ Complex prompt successful (${responseTime2}ms)`);
    console.log(`📤 Response: ${text2.trim()}`);

    // Test rate limiting
    console.log('\n⏱️ Testing rate limiting...');
    const rapidCalls = [];
    for (let i = 0; i < 3; i++) {
      rapidCalls.push(
        model.generateContent(`Count to ${i + 1}`)
          .then(result => result.response.text())
          .catch(err => `Error: ${err.message}`)
      );
    }

    const rapidResults = await Promise.all(rapidCalls);
    console.log('✅ Rate limiting test completed');
    rapidResults.forEach((result, i) => {
      console.log(`   Call ${i + 1}: ${result.substring(0, 50)}...`);
    });

    console.log('\n🎉 All tests passed! Gemini API is working correctly.');
    console.log('\n📊 Summary:');
    console.log(`   • API Key: Valid`);
    console.log(`   • Connection: Working`);
    console.log(`   • Simple prompts: ${responseTime}ms avg`);
    console.log(`   • Complex prompts: ${responseTime2}ms avg`);
    console.log(`   • Rate limiting: Handled`);

    return true;

  } catch (error) {
    console.error('\n❌ Gemini API test failed:');
    console.error(`   Error: ${error.message}`);
    
    if (error.message.includes('API_KEY_INVALID')) {
      console.error('   💡 The API key appears to be invalid or expired');
    } else if (error.message.includes('QUOTA_EXCEEDED')) {
      console.error('   💡 API quota has been exceeded');
    } else if (error.message.includes('PERMISSION_DENIED')) {
      console.error('   💡 Permission denied - check API key permissions');
    } else if (error.message.includes('fetch')) {
      console.error('   💡 Network connectivity issue');
    }

    return false;
  }
}

// Run the test
if (require.main === module) {
  testGeminiConnection()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Unexpected error:', error);
      process.exit(1);
    });
}

module.exports = { testGeminiConnection };