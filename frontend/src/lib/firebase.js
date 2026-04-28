import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAypfQuPXE0sHdMKQ6kRQ1vAQzzUMKpilw",
  authDomain: "cryptolity-b0612.firebaseapp.com",
  projectId: "cryptolity-b0612",
  storageBucket: "cryptolity-b0612.firebasestorage.app",
  messagingSenderId: "736669516075",
  appId: "1:736669516075:web:2e69ea711b072e0e92c56e",
  measurementId: "G-1L9DJ6P9VE"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
