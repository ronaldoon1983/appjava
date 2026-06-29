import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBYT9aqfa6A_DNnGnAmRTkB-3U96EckDUk",
  authDomain: "sistema-login-f0adb.firebaseapp.com",
  projectId: "sistema-login-f0adb",
  storageBucket: "sistema-login-f0adb.firebasestorage.app",
  messagingSenderId: "309761187178",
  appId: "1:309761187178:web:abf9ab6e0db8ec6bf81913",
  measurementId: "G-QKTXJBZT9F"
};

const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth: Auth = getAuth(app);
const db: Firestore = getFirestore(app);

export { app, auth, db };
