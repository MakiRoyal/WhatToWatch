// =============================================
// Configuration Firebase
// =============================================
import { initializeApp, getApps, getApp } from 'firebase/app';
// Importer depuis @firebase/auth (pas firebase/auth) :
// firebase/auth n'a pas de condition "react-native" dans ses exports et livre
// le bundle web — @firebase/auth a la condition react-native → expose getReactNativePersistence
import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
  signInAnonymously,
  onAuthStateChanged,
  type Auth,
} from '@firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Initialise l'app Firebase une seule fois
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Auth — initializeAuth avec persistance AsyncStorage pour React Native
// getReactNativePersistence doit être importé depuis @firebase/auth/dist/rn
let auth: Auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  // Hot reload : auth déjà initialisé pour cette instance d'app
  auth = getAuth(app);
}

export { auth };
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

export const signInAnon = () => signInAnonymously(auth);
export { onAuthStateChanged };
export default app;
