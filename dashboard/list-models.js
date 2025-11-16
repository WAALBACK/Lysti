import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI("AIzaSyDFXHaKc_msajgsWWkvKNHnCHFXz6Sg3kA");

async function listModels() {
  try {
    console.log('🔍 Listing available Gemini models...\n');
    
    const models = await genAI.listModels();
    
    console.log('📋 Available Models:');
    models.forEach((model, index) => {
      console.log(`${index + 1}. ${model.name}`);
      console.log(`   Display Name: ${model.displayName || 'N/A'}`);
      console.log(`   Supported Methods: ${model.supportedGenerationMethods?.join(', ') || 'N/A'}`);
      console.log('');
    });

    // Find models that support generateContent
    const textModels = models.filter(m => 
      m.supportedGenerationMethods?.includes('generateContent')
    );

    if (textModels.length > 0) {
      console.log('✅ Models that support generateContent:');
      textModels.forEach(model => {
        console.log(`   - ${model.name}`);
      });
    }

  } catch (error) {
    console.error('❌ Error listing models:', error.message);
  }
}

listModels();