import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, Auth } from 'firebase/auth';
// @ts-ignore: exported at runtime by the React Native build of firebase/auth
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getFunctions, Functions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { env, firebaseConfigured } from './env';

let auth: Auth | null = null, db: Firestore | null = null, storage: FirebaseStorage | null = null, fns: Functions | null = null;

if (firebaseConfigured) {
  const app = getApps().length ? getApp() : initializeApp({
    apiKey: env.apiKey, authDomain: env.authDomain, projectId: env.projectId,
    storageBucket: env.storageBucket, messagingSenderId: env.messagingSenderId, appId: env.appId,
  });
  try { auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); }
  catch { auth = getAuth(app); }
  db = getFirestore(app); storage = getStorage(app); fns = getFunctions(app, env.region);
}
export { auth, db, storage, fns };
