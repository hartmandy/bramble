import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  type Auth,
} from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

// Firebase config loaded from window (injected by root loader)
declare global {
  interface Window {
    __FIREBASE_CONFIG__?: {
      apiKey: string;
      authDomain: string;
      projectId: string;
      storageBucket: string;
      messagingSenderId: string;
      appId: string;
    };
  }
}

// Only initialize Firebase on the client side
let app;
let auth: Auth | null;
let dbInternal: Firestore | null;
let storage: FirebaseStorage | null;

if (typeof window !== "undefined") {
  // Get config from window (injected by root loader)
  const firebaseConfig = window.__FIREBASE_CONFIG__;

  if (!firebaseConfig) {
    console.error("Firebase config not found on window object");
    app = null as any;
    auth = null as any;
    dbInternal = null as any;
    storage = null as any;
  } else {
    // Initialize Firebase only once
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    dbInternal = getFirestore(app);
    storage = getStorage(app);

    // Set persistence to local storage (default, but making it explicit)
    setPersistence(auth, browserLocalPersistence).catch((error) => {
      console.error("Error setting auth persistence:", error);
    });
  }
} else {
  // Server-side: create dummy objects to avoid import errors
  app = null as any;
  auth = null as any;
  dbInternal = null as any;
  storage = null as any;
}

// Export db with proper type assertion for client-side usage
export { auth, storage };
export const db: Firestore = dbInternal as Firestore;
export default app;
