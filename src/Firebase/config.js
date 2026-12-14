import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

const hasPlaceholder = (val) =>
  !val || val.startsWith('your_') || val.includes('your-project-id');

export const isFirebaseConfigured = Boolean(
  !hasPlaceholder(firebaseConfig.apiKey) &&
    !hasPlaceholder(firebaseConfig.authDomain) &&
    !hasPlaceholder(firebaseConfig.projectId) &&
    !hasPlaceholder(firebaseConfig.appId)
);

let app = null;
let auth = null;
let db = null;
let storage = null;
let functions = null;

// Separate Firebase app instance so Admin Portal login and Customer storefront Sign In never collide
let adminApp = null;
let adminAuth = null;
let adminDb = null;
let adminStorage = null;
let adminFunctions = null;

if (isFirebaseConfigured) {
  app = getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  functions = getFunctions(app);

  adminApp =
    getApps().find((a) => a.name === 'admin-portal') ||
    initializeApp(firebaseConfig, 'admin-portal');
  adminAuth = getAuth(adminApp);
  adminDb = getFirestore(adminApp);
  adminStorage = getStorage(adminApp);
  adminFunctions = getFunctions(adminApp);
}

export {
  firebaseConfig,
  app,
  auth,
  db,
  storage,
  functions,
  adminApp,
  adminAuth,
  adminDb,
  adminStorage,
  adminFunctions,
};
