import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAHwbBI5-ltIlV-UsN49T6lfr34e-vAtP8",
  authDomain: "ecolist-f211c.firebaseapp.com",
  databaseURL: "https://ecolist-f211c-default-rtdb.firebaseio.com",
  projectId: "ecolist-f211c",
  storageBucket: "ecolist-f211c.firebasestorage.app",
  messagingSenderId: "45987059245",
  appId: "1:45987059245:web:86c2032253bfda59ab4aa4",
  measurementId: "G-LC4S7LC1DQ"
};

// Initialize Firebase App
const firebaseApp = initializeApp(firebaseConfig);

// Initialize the Gemini Developer API backend service
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

// Create a GenerativeModel instance
const model = getGenerativeModel(ai, { model: "gemini-2.5-flash" });

export class FirebaseGeminiService {
  private model = model;

  /**
   * Generate text content from a prompt
   */
  async generateContent(prompt: string): Promise<string> {
    try {
      const result = await this.model.generateContent(prompt);
      const response = result.response;
      return response.text();
    } catch (error) {
      console.error('Error generating content:', error);
      throw new Error('Failed to generate content');
    }
  }

  /**
   * Generate product recommendations
   */
  async generateProductRecommendations(productData: any): Promise<string> {
    const prompt = `Based on this product data: ${JSON.stringify(productData)}, 
    provide detailed recommendations for optimization including:
    - Title improvements
    - Description enhancements
    - Pricing strategy
    - Category suggestions
    - SEO keywords`;

    return this.generateContent(prompt);
  }

  /**
   * Generate content for specific fields
   */
  async generateFieldContent(fieldType: string, context: any): Promise<string> {
    const prompts = {
      title: `Generate an optimized product title for: ${JSON.stringify(context)}`,
      description: `Write a compelling product description for: ${JSON.stringify(context)}`,
      keywords: `Generate SEO keywords for this product: ${JSON.stringify(context)}`,
      category: `Suggest the best category for this product: ${JSON.stringify(context)}`
    };

    const prompt = prompts[fieldType as keyof typeof prompts] || 
                  `Generate content for ${fieldType}: ${JSON.stringify(context)}`;
    
    return this.generateContent(prompt);
  }

  /**
   * Analyze competitor data
   */
  async analyzeCompetitors(competitorData: any[]): Promise<string> {
    const prompt = `Analyze these competitor products and provide insights: 
    ${JSON.stringify(competitorData)}
    
    Include:
    - Pricing analysis
    - Feature comparison
    - Market positioning
    - Competitive advantages`;

    return this.generateContent(prompt);
  }

  /**
   * Generate batch content for multiple products
   */
  async generateBatchContent(products: any[]): Promise<{ [key: string]: string }> {
    const results: { [key: string]: string } = {};
    
    for (const product of products) {
      try {
        const content = await this.generateProductRecommendations(product);
        results[product.id || product.name] = content;
      } catch (error) {
        console.error(`Error generating content for product ${product.id}:`, error);
        results[product.id || product.name] = 'Error generating content';
      }
    }
    
    return results;
  }
}

// Export singleton instance
export const firebaseGeminiService = new FirebaseGeminiService();
export default firebaseGeminiService;