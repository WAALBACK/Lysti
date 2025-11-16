import { GoogleGenerativeAI } from "@google/generative-ai";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";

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
const db = getFirestore(firebaseApp);

// Initialize Gemini AI with API key (using the key directly since env loading is complex in ES modules)
const GEMINI_API_KEY = "AIzaSyDFXHaKc_msajgsWWkvKNHnCHFXz6Sg3kA";
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Try different model names until one works
const modelNames = ["gemini-1.5-pro", "gemini-pro", "gemini-1.5-flash", "models/gemini-pro"];
let model = null;
let workingModel = null;

// Test function
async function testFirebaseGemini() {
  try {
    console.log('Testing Firebase + Gemini integration...');
    
    // Test 1: Gemini AI content generation
    console.log('1. Testing Gemini AI content generation...');
    const prompt = "Generate a short product title for a wireless bluetooth headphone";
    const result = await model.generateContent(prompt);
    const response = result.response;
    const generatedText = response.text();
    
    console.log('✅ Gemini AI generation successful!');
    console.log('Generated text:', generatedText);
    
    // Test 2: Firebase Firestore integration
    console.log('2. Testing Firebase Firestore integration...');
    const testDoc = {
      prompt: prompt,
      generatedContent: generatedText,
      timestamp: new Date().toISOString(),
      model: "gemini-1.5-pro"
    };
    
    const docRef = doc(db, "ai-tests", `test-${Date.now()}`);
    await setDoc(docRef, testDoc);
    console.log('✅ Data saved to Firestore successfully!');
    
    // Test 3: Read back from Firestore
    const savedDoc = await getDoc(docRef);
    if (savedDoc.exists()) {
      console.log('✅ Data retrieved from Firestore successfully!');
      console.log('Retrieved data:', savedDoc.data());
    } else {
      throw new Error('Document not found in Firestore');
    }
    
    console.log('✅ Firebase + Gemini integration fully successful!');
    return {
      generatedText,
      firestoreDoc: savedDoc.data()
    };
    
  } catch (error) {
    console.error('❌ Firebase + Gemini integration failed:', error);
    console.error('Error details:', {
      code: error.code,
      message: error.message,
      stack: error.stack
    });
    throw error;
  }
}

// Run the test
testFirebaseGemini()
  .then(() => {
    console.log('Test completed successfully');
  })
  .catch((error) => {
    console.error('Test failed:', error);
  });