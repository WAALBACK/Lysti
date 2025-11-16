/**
 * Test API Key Validity
 */

const fs = require("fs");
const path = require("path");

// Load environment variables from .env.local
function loadEnvLocal() {
  const envPath = path.join(__dirname, ".env.local");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");

    // Parse environment variables
    const lines = envContent.split("\n");
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine && !trimmedLine.startsWith("#")) {
        const [key, ...valueParts] = trimmedLine.split("=");
        if (key && valueParts.length > 0) {
          const value = valueParts.join("=").replace(/^["']|["']$/g, "");
          process.env[key.trim()] = value;
        }
      }
    }
  }
}

// Load environment variables
loadEnvLocal();

async function testApiKey() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("❌ GEMINI_API_KEY not found in environment variables");
    console.log("Please add GEMINI_API_KEY to your .env.local file");
    return false;
  }

  console.log("🔑 API Key found, testing validity...");

  try {
    const { GoogleGenerativeAI } = require("@google/generative-ai");

    // Initialize the AI client
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    // Test with a simple prompt
    const prompt = 'Say "API key is working" if you can read this.';
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    console.log("✅ API Key is valid!");
    console.log("Response:", text);
    return true;
  } catch (error) {
    console.error("❌ API Key test failed:", error.message);

    if (error.message.includes("API_KEY_INVALID")) {
      console.log(
        "The API key appears to be invalid. Please check your GEMINI_API_KEY."
      );
    } else if (error.message.includes("quota")) {
      console.log(
        "API quota exceeded. The key is valid but you may have hit rate limits."
      );
    } else {
      console.log("Error details:", error);
    }

    return false;
  }
}

// Run the test
if (require.main === module) {
  testApiKey()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error("Unexpected error:", error);
      process.exit(1);
    });
}

module.exports = { testApiKey, loadEnvLocal };
