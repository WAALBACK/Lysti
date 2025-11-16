/**
 * Check Available Gemini Models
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

async function checkModels() {
  console.log('🔍 Checking Available Gemini Models...\n');

  try {
    loadEnvLocal();
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      console.error('❌ GEMINI_API_KEY not found');
      return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    
    // List available models
    const models = await genAI.listModels();
    
    console.log('📋 Available Models:');
    models.forEach((model, index) => {
      console.log(`${index + 1}. ${model.name}`);
      console.log(`   Display Name: ${model.displayName}`);
      console.log(`   Description: ${model.description}`);
      console.log(`   Supported Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
      console.log('');
    });

    // Test with the first available model that supports generateContent
    const textModel = models.find(m => 
      m.supportedGenerationMethods?.includes('generateContent')
    );

    if (textModel) {
      console.log(`🧪 Testing with model: ${textModel.name}`);
      const model = genAI.getGenerativeModel({ model: textModel.name });
      
      const result = await model.generateContent('Say "Hello from Gemini!" and nothing else.');
      const response = await result.response;
      const text = response.text();
      
      console.log(`✅ Test successful!`);
      console.log(`📤 Response: "${text.trim()}"`);
      console.log(`\n💡 Use this model name in your code: ${textModel.name}`);
    } else {
      console.log('❌ No models found that support generateContent');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkModels();