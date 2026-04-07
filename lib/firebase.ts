import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyCiW8qqllGSccny152jbw7ksr63vvWg-Ok",
    authDomain: "pardarshi-b3989.firebaseapp.com",
    projectId: "pardarshi-b3989",
    storageBucket: "pardarshi-b3989.firebasestorage.app",
    messagingSenderId: "788542647282",
    appId: "1:788542647282:web:7a853546edbfe7cdbe196b",
    measurementId: "G-WCE5YQ3002"
};

// Initialize Firebase only once to prevent Next.js hot-reload errors
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// Optional: Force account selection every time for better UX especially if users have multiple profiles
googleProvider.setCustomParameters({
    prompt: 'select_account'
});

export { app, auth, db, googleProvider };
