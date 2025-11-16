// Complete Firebase configuration matching your setup
import { initializeApp } from "firebase/app"
import { getAnalytics } from "firebase/analytics"
import { getAuth } from "firebase/auth"
import { getFirestore } from "firebase/firestore"
import { getDatabase } from "firebase/database"
import { getStorage } from "firebase/storage"

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAHwbBI5-ltIlV-UsN49T6lfr34e-vAtP8",
  authDomain: "ecolist-f211c.firebaseapp.com",
  databaseURL: "https://ecolist-f211c-default-rtdb.firebaseio.com",
  projectId: "ecolist-f211c",
  storageBucket: "ecolist-f211c.firebasestorage.app",
  messagingSenderId: "45987059245",
  appId: "1:45987059245:web:86c2032253bfda59ab4aa4",
  measurementId: "G-LC4S7LC1DQ"
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)

// Initialize Firebase services
export const auth = getAuth(app)
export const db = getFirestore(app)
export const database = getDatabase(app)
export const storage = getStorage(app)

// Initialize Analytics (only in browser environment)
export let analytics: any = null
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app)
}

export { app }
export default app