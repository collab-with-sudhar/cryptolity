// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAypfQuPXE0sHdMKQ6kRQ1vAQzzUMKpilw",
  authDomain: "cryptolity-b0612.firebaseapp.com",
  projectId: "cryptolity-b0612",
  storageBucket: "cryptolity-b0612.firebasestorage.app",
  messagingSenderId: "736669516075",
  appId: "1:736669516075:web:2e69ea711b072e0e92c56e",
  measurementId: "G-1L9DJ6P9VE"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
